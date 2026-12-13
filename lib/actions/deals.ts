"use server";

import { revalidatePath } from "next/cache";
import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { saveUpload, type SavedFile } from "@/lib/uploads";
import { SKILL_LABEL } from "@/lib/labels";
import { som } from "@/lib/format";
import type { ActionResult, DB, Notification, User } from "@/lib/types";
import { plainName, splitTotal } from "@/components/deal/plan";

// Kelishuv: proposals → contract with escrow → milestones → review.
// Every action re-checks the role and the party on the server, inside mutate(),
// so a stale page or a hand-made request can never move money it should not.

class DealError extends Error {}

const fail = (message: string): ActionResult => ({ ok: false, message });

async function actor(role: "designer" | "company"): Promise<User | ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Avval tizimga kiring");
  if (user.role !== role) return fail(role === "company" ? "Bu amal faqat buyurtmachi uchun" : "Bu amal faqat dizayner uchun");
  return user;
}

const isUser = (x: User | ActionResult): x is User => "role" in x;

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** "8 500 000" / "8500000" → 8500000; NaN when empty or not a number. */
function int(fd: FormData, key: string): number {
  const raw = str(fd, key).replace(/[\s  ]/g, "");
  if (!/^\d+$/.test(raw)) return Number.NaN;
  return Number(raw);
}

function notify(db: DB, userId: string, text: string, href?: string): void {
  const n: Notification = { id: newId("n"), userId, text, href, read: false, createdAt: nowIso() };
  db.notifications.push(n);
}

function run<T>(fn: (db: DB) => T): T | ActionResult {
  try {
    return mutate(fn);
  } catch (e) {
    if (e instanceof DealError) return fail(e.message);
    throw e;
  }
}

function revalidateDeal(paths: string[]): void {
  for (const p of paths) revalidatePath(p);
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ */
/* Designer → proposal                                                 */
/* ------------------------------------------------------------------ */

export async function sendProposal(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("designer");
  if (!isUser(user)) return user;

  const briefId = str(fd, "briefId");
  const price = int(fd, "price");
  const days = int(fd, "days");
  const message = str(fd, "message");

  if (!Number.isFinite(price) || price < 100_000) return fail("Narxni so‘mda kiriting (kamida 100 000)");
  if (price > 1_000_000_000) return fail("Narx juda katta");
  if (!Number.isFinite(days) || days < 1 || days > 365) return fail("Muddatni 1–365 kun oralig‘ida kiriting");
  if (message.length < 10) return fail("Xabarda nima qilishingizni qisqacha yozing");
  if (message.length > 1200) return fail("Xabar 1200 belgidan oshmasin");

  const r = run((db) => {
    const brief = db.briefs.find((b) => b.id === briefId);
    if (!brief) throw new DealError("Brief topilmadi");
    if (brief.status !== "open") throw new DealError("Bu brief takliflarni qabul qilmayapti");
    if (!db.designers.some((d) => d.userId === user.id)) throw new DealError("Dizayner profili topilmadi");
    if (db.proposals.some((p) => p.briefId === brief.id && p.designerId === user.id))
      throw new DealError("Siz bu briefga taklif yuborgansiz");

    db.proposals.push({
      id: newId("pr"),
      briefId: brief.id,
      designerId: user.id,
      price,
      days,
      message,
      status: "pending",
      createdAt: nowIso(),
    });
    notify(db, brief.companyId, `${user.name} «${brief.title}» briefiga taklif yubordi: ${som(price)}, ${days} kun`, `/briefs/${brief.id}`);
    return brief.id;
  });
  if (typeof r !== "string") return r;

  revalidateDeal([`/briefs/${r}`, "/briefs", "/dashboard"]);
  return { ok: true, message: "Taklif yuborildi. Buyurtmachi javobini bildirishnomada ko‘rasiz" };
}

/* ------------------------------------------------------------------ */
/* Company → choose a proposal, fund escrow                           */
/* ------------------------------------------------------------------ */

export async function acceptProposal(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("company");
  if (!isUser(user)) return user;
  const proposalId = str(fd, "proposalId");

  const r = run((db) => {
    const proposal = db.proposals.find((p) => p.id === proposalId);
    if (!proposal) throw new DealError("Taklif topilmadi");
    const brief = db.briefs.find((b) => b.id === proposal.briefId);
    if (!brief) throw new DealError("Brief topilmadi");
    if (brief.companyId !== user.id) throw new DealError("Bu brief sizga tegishli emas");
    if (brief.status !== "open") throw new DealError("Bu brief bo‘yicha dizayner allaqachon tanlangan");
    if (proposal.status !== "pending") throw new DealError("Bu taklif endi faol emas");
    if (db.contracts.some((c) => c.briefId === brief.id)) throw new DealError("Bu brief bo‘yicha shartnoma bor");

    const company = db.companies.find((c) => c.userId === user.id);
    if (!company) throw new DealError("Kompaniya profili topilmadi");
    const designer = db.users.find((u) => u.id === proposal.designerId && u.role === "designer");
    if (!designer) throw new DealError("Dizayner topilmadi");

    const total = Math.round(proposal.price);
    if (company.balance < total)
      throw new DealError(`Balans yetarli emas: yana ${som(total - company.balance)} kerak`);

    const now = nowIso();
    const contractId = newId("ct");

    // 1. proposals: chosen one accepted, the rest politely declined
    proposal.status = "accepted";
    for (const p of db.proposals) {
      if (p.briefId === brief.id && p.id !== proposal.id && p.status === "pending") {
        p.status = "rejected";
        notify(
          db,
          p.designerId,
          `«${brief.title}»: ${plainName(user.name)} bu safar boshqa dizaynerni tanladi. Taklifingiz uchun rahmat, sizga mos yangi brieflar kutmoqda`,
          "/briefs",
        );
      }
    }

    // 2. brief moves to work
    brief.status = "in_progress";

    // 3. money: company wallet → escrow (sum of held milestones)
    company.balance -= total;

    // 4. contract + 3 milestones (30 / 40 / 30), NDA signed automatically
    db.contracts.push({
      id: contractId,
      briefId: brief.id,
      proposalId: proposal.id,
      designerId: designer.id,
      companyId: user.id,
      total,
      status: "active",
      ndaSigned: true,
      createdAt: now,
    });
    for (const m of splitTotal(total)) {
      db.milestones.push({
        id: newId("m"),
        contractId,
        order: m.order,
        title: m.title,
        pct: m.pct,
        amount: m.amount,
        status: "held",
      });
    }

    notify(
      db,
      designer.id,
      `${plainName(user.name)} sizni tanladi: «${brief.title}». ${som(total)} escrow’ga tushdi, NDA imzolandi`,
      `/contracts/${contractId}`,
    );
    return { contractId, briefId: brief.id, total };
  });
  if (!("contractId" in r)) return r;

  revalidateDeal([`/briefs/${r.briefId}`, "/briefs", "/contracts", `/contracts/${r.contractId}`, "/dashboard"]);
  return {
    ok: true,
    message: `Shartnoma tuzildi. ${som(r.total)} escrow’da`,
    redirectTo: `/contracts/${r.contractId}`,
  };
}

/* ------------------------------------------------------------------ */
/* Company → invite a recommended designer                             */
/* ------------------------------------------------------------------ */

export async function inviteDesigner(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("company");
  if (!isUser(user)) return user;
  const briefId = str(fd, "briefId");
  const designerId = str(fd, "designerId");

  const r = run((db) => {
    const brief = db.briefs.find((b) => b.id === briefId);
    if (!brief) throw new DealError("Brief topilmadi");
    if (brief.companyId !== user.id) throw new DealError("Bu brief sizga tegishli emas");
    if (brief.status !== "open") throw new DealError("Brief yopilgan, taklif yuborib bo‘lmaydi");
    const designer = db.users.find((u) => u.id === designerId && u.role === "designer");
    if (!designer) throw new DealError("Dizayner topilmadi");
    if (db.proposals.some((p) => p.briefId === brief.id && p.designerId === designer.id))
      throw new DealError(`${designer.name} allaqachon taklif yuborgan`);

    const href = `/briefs/${brief.id}`;
    const already = db.notifications.some((n) => n.userId === designer.id && n.href === href && n.text.includes("briefiga taklif qildi"));
    if (already) return { name: designer.name, again: true };

    notify(db, designer.id, `${plainName(user.name)} sizni «${brief.title}» briefiga taklif qildi`, href);
    return { name: designer.name, again: false };
  });
  if (!("name" in r)) return r;

  revalidateDeal([`/briefs/${briefId}`]);
  return { ok: true, message: r.again ? `${r.name} allaqachon taklif qilingan` : `${r.name}ga taklif yuborildi` };
}

/* ------------------------------------------------------------------ */
/* Designer → deliver a milestone (file is sealed with SHA-256)        */
/* ------------------------------------------------------------------ */

export async function submitMilestone(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("designer");
  if (!isUser(user)) return user;
  const milestoneId = str(fd, "milestoneId");
  const note = str(fd, "note").slice(0, 800);

  // Cheap party check before writing anything to disk (re-checked inside mutate below).
  const snap = readDB();
  const target = snap.milestones.find((x) => x.id === milestoneId);
  const owner = target && snap.contracts.find((c) => c.id === target.contractId);
  if (!target || !owner) return fail("Bosqich topilmadi");
  if (owner.designerId !== user.id) return fail("Bu shartnoma sizga tegishli emas");
  if (owner.status !== "active" || target.status !== "held") return fail("Bu bosqichni hozir topshirib bo‘lmaydi");
  if (snap.milestones.some((x) => x.contractId === owner.id && x.order < target.order && x.status !== "paid"))
    return fail("Avval oldingi bosqich qabul qilinishi kerak");

  const file = fd.get("file");
  let saved: SavedFile | null = null;
  try {
    saved = await saveUpload(file instanceof File ? file : null);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Faylni saqlab bo‘lmadi");
  }
  if (!saved) return fail("Topshiriladigan faylni tanlang");
  const upload = saved;

  const r = run((db) => {
    const m = db.milestones.find((x) => x.id === milestoneId);
    if (!m) throw new DealError("Bosqich topilmadi");
    const contract = db.contracts.find((c) => c.id === m.contractId);
    if (!contract) throw new DealError("Shartnoma topilmadi");
    if (contract.designerId !== user.id) throw new DealError("Bu shartnoma sizga tegishli emas");
    if (contract.status !== "active") throw new DealError("Shartnoma yakunlangan");
    if (m.status !== "held") throw new DealError(m.status === "paid" ? "Bu bosqich to‘langan" : "Bu bosqich tekshiruvda");
    const earlierOpen = db.milestones.some((x) => x.contractId === contract.id && x.order < m.order && x.status !== "paid");
    if (earlierOpen) throw new DealError("Avval oldingi bosqich qabul qilinishi kerak");

    m.status = "submitted";
    m.fileUrl = upload.url;
    m.fileName = upload.name;
    m.sha256 = upload.sha256;
    m.note = note || undefined;
    m.submittedAt = nowIso();
    m.paidAt = undefined;

    const brief = db.briefs.find((b) => b.id === contract.briefId);
    notify(
      db,
      contract.companyId,
      `${user.name} «${m.title}» bosqichini topshirdi${brief ? ` (${brief.title})` : ""}. Tekshirib, qabul qiling`,
      `/contracts/${contract.id}`,
    );
    return { contractId: contract.id, title: m.title };
  });
  if (!("contractId" in r)) return r;

  revalidateDeal([`/contracts/${r.contractId}`, "/contracts", "/dashboard"]);
  return { ok: true, message: `«${r.title}» topshirildi va muhrlandi` };
}

/* ------------------------------------------------------------------ */
/* Company → accept a milestone, release its money                     */
/* ------------------------------------------------------------------ */

export async function approveMilestone(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("company");
  if (!isUser(user)) return user;
  const milestoneId = str(fd, "milestoneId");

  const r = run((db) => {
    const m = db.milestones.find((x) => x.id === milestoneId);
    if (!m) throw new DealError("Bosqich topilmadi");
    const contract = db.contracts.find((c) => c.id === m.contractId);
    if (!contract) throw new DealError("Shartnoma topilmadi");
    if (contract.companyId !== user.id) throw new DealError("Bu shartnoma sizga tegishli emas");
    if (contract.status !== "active") throw new DealError("Shartnoma yakunlangan");
    if (m.status !== "submitted") throw new DealError(m.status === "paid" ? "Bu bosqich allaqachon to‘langan" : "Dizayner hali topshirmagan");

    // escrow → designer
    m.status = "paid";
    m.paidAt = nowIso();
    notify(db, contract.designerId, `«${m.title}» bosqichi uchun ${som(m.amount)} o‘tkazildi`, `/contracts/${contract.id}`);

    // Tikuv izi: today's cell gets one shade darker
    const designer = db.designers.find((d) => d.userId === contract.designerId);
    if (designer && designer.activity.length) {
      const last = designer.activity.length - 1;
      designer.activity[last] = Math.min(4, (designer.activity[last] ?? 0) + 1);
    }

    const all = db.milestones.filter((x) => x.contractId === contract.id);
    const brief = db.briefs.find((b) => b.id === contract.briefId);
    const designerUser = db.users.find((u) => u.id === contract.designerId);
    let completed = false;
    let earned: string[] = [];

    if (all.length > 0 && all.every((x) => x.status === "paid")) {
      completed = true;
      contract.status = "completed";
      if (brief) brief.status = "closed";

      // Mahorat pasporti: accepted work grants the brief's skills as verified badges
      if (designer && brief) {
        const fresh = brief.skills.filter((s) => !designer.verifiedSkills.includes(s));
        designer.verifiedSkills.push(...fresh);
        for (const s of brief.skills) if (!designer.skills.includes(s)) designer.skills.push(s);
        earned = fresh.map((s) => SKILL_LABEL[s]);
        const confirmed = brief.skills.map((s) => SKILL_LABEL[s]).join(", ");
        notify(
          db,
          contract.designerId,
          fresh.length
            ? `Pasportingizga yangi belgi: ${earned.join(", ")}`
            : `Shartnoma yakunlandi. ${confirmed} yana bir qabul qilingan ish bilan tasdiqlandi`,
          designerUser ? `/designers/${designerUser.slug}` : `/contracts/${contract.id}`,
        );
      }
      notify(db, user.id, `«${brief?.title ?? "Shartnoma"}» yakunlandi. Dizaynerga sharh qoldiring`, `/contracts/${contract.id}`);
    }

    return { contractId: contract.id, amount: m.amount, completed, earned, briefId: contract.briefId, slug: designerUser?.slug };
  });
  if (!("contractId" in r)) return r;

  revalidateDeal([
    `/contracts/${r.contractId}`,
    "/contracts",
    "/dashboard",
    `/briefs/${r.briefId}`,
    "/briefs",
    ...(r.slug ? [`/designers/${r.slug}`] : []),
  ]);
  return {
    ok: true,
    message: r.completed
      ? `${som(r.amount)} o‘tkazildi. Shartnoma yakunlandi`
      : `${som(r.amount)} dizaynerga o‘tkazildi`,
  };
}

/* ------------------------------------------------------------------ */
/* Company → send a milestone back with a note                         */
/* ------------------------------------------------------------------ */

export async function requestChanges(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("company");
  if (!isUser(user)) return user;
  const milestoneId = str(fd, "milestoneId");
  const note = str(fd, "note");
  if (note.length < 5) return fail("Nimani o‘zgartirish kerakligini yozing");
  if (note.length > 800) return fail("Izoh 800 belgidan oshmasin");

  const r = run((db) => {
    const m = db.milestones.find((x) => x.id === milestoneId);
    if (!m) throw new DealError("Bosqich topilmadi");
    const contract = db.contracts.find((c) => c.id === m.contractId);
    if (!contract) throw new DealError("Shartnoma topilmadi");
    if (contract.companyId !== user.id) throw new DealError("Bu shartnoma sizga tegishli emas");
    if (contract.status !== "active") throw new DealError("Shartnoma yakunlangan");
    if (m.status !== "submitted") throw new DealError("Faqat tekshiruvdagi bosqichni qaytarish mumkin");

    // Money stays in escrow. The previous file and seal remain visible; the note now holds the company's comment.
    m.status = "held";
    m.note = note;
    m.changeNote = note;
    m.returnedAt = nowIso();
    notify(db, contract.designerId, `«${m.title}» izoh bilan qaytarildi: ${note.length > 90 ? `${note.slice(0, 90)}…` : note}`, `/contracts/${contract.id}`);
    return { contractId: contract.id, title: m.title };
  });
  if (!("contractId" in r)) return r;

  revalidateDeal([`/contracts/${r.contractId}`, "/contracts"]);
  return { ok: true, message: `«${r.title}» izoh bilan qaytarildi. Pul escrow’da qoladi` };
}

/* ------------------------------------------------------------------ */
/* Company → review after completion                                   */
/* ------------------------------------------------------------------ */

export async function leaveReview(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("company");
  if (!isUser(user)) return user;
  const contractId = str(fd, "contractId");
  const rating = int(fd, "rating");
  const text = str(fd, "text");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Bahoni tanlang (1–5)");
  if (text.length < 10) return fail("Sharhga bir-ikki jumla yozing");
  if (text.length > 1000) return fail("Sharh 1000 belgidan oshmasin");

  const r = run((db) => {
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) throw new DealError("Shartnoma topilmadi");
    if (contract.companyId !== user.id) throw new DealError("Bu shartnoma sizga tegishli emas");
    if (contract.status !== "completed") throw new DealError("Sharh shartnoma yakunlangach qoldiriladi");
    if (db.reviews.some((x) => x.contractId === contract.id)) throw new DealError("Sharh allaqachon qoldirilgan");

    db.reviews.push({
      id: newId("r"),
      contractId: contract.id,
      designerId: contract.designerId,
      companyId: user.id,
      rating,
      text,
      createdAt: nowIso(),
    });
    const designerUser = db.users.find((u) => u.id === contract.designerId);
    notify(db, contract.designerId, `${plainName(user.name)} sizga ${"★".repeat(rating)} sharh qoldirdi`, designerUser ? `/designers/${designerUser.slug}?tab=sharhlar` : `/contracts/${contract.id}`);
    return { contractId: contract.id, slug: designerUser?.slug };
  });
  if (!("contractId" in r)) return r;

  revalidateDeal([`/contracts/${r.contractId}`, ...(r.slug ? [`/designers/${r.slug}`] : [])]);
  return { ok: true, message: "Rahmat! Sharh dizayner profiliga qo‘shildi" };
}
