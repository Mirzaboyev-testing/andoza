import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { saveUpload, type SavedFile } from "@/lib/uploads";
import { SKILL_LABEL } from "@/lib/labels";
import { som } from "@/lib/format";
import { AUTO_RELEASE_HOURS, PROPOSAL_LIMIT, activeProposals, addHours, contractFeePct, feeFor, isAboutCompany, isAboutDesigner, splitPayout } from "@/lib/rules";
import type { ActionResult, Contract, DB, Milestone, Notification, Stage, User } from "@/lib/types";
import { planFor, planForBrief, plainName, splitTotal } from "@/components/deal/plan";

// Kelishuv: proposals → contract with escrow → milestones → review.
// Static build: these are plain async functions over the browser store.
// Every action still re-checks the role and the party inside mutate(),
// so a stale page or a second tab can never move money it should not.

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
  // the preview (components/deal/fee.tsx) also accepts "8.500.000" and "8 500 000 so‘m"
  const raw = str(fd, key).replace(/so[‘'’`]?m/gi, "").replace(/[\s\u00a0\u202f.,_]/g, "");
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
    if (!brief) throw new DealError("Buyurtma topilmadi");
    if (brief.status !== "open") throw new DealError("Bu buyurtma arizalarni qabul qilmayapti");
    if (!db.designers.some((d) => d.userId === user.id)) throw new DealError("Dizayner profili topilmadi");
    if (db.proposals.some((p) => p.briefId === brief.id && p.designerId === user.id))
      throw new DealError("Siz bu buyurtmaga ariza yuborgansiz");
    if (activeProposals(db.proposals, brief.id).length >= PROPOSAL_LIMIT)
      throw new DealError(`Bu buyurtmaga ${PROPOSAL_LIMIT} ta ariza yig‘ildi`);

    db.proposals.push({
      id: newId("pr"),
      briefId: brief.id,
      designerId: user.id,
      price,
      days,
      message,
      status: "pending",
      stage: "yangi",
      createdAt: nowIso(),
    });
    notify(db, brief.companyId, `${user.name} «${brief.title}» buyurtmasiga ariza yubordi: ${som(price)}, ${days} kun`, `/briefs/view?id=${brief.id}`);
    return brief.id;
  });
  if (typeof r !== "string") return r;

  return { ok: true, message: "Ariza yuborildi. Buyurtmachi javobini bildirishnomada ko‘rasiz" };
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
    if (!proposal) throw new DealError("Ariza topilmadi");
    const brief = db.briefs.find((b) => b.id === proposal.briefId);
    if (!brief) throw new DealError("Buyurtma topilmadi");
    if (brief.companyId !== user.id) throw new DealError("Bu buyurtma sizga tegishli emas");
    if (brief.status !== "open") throw new DealError("Bu buyurtma bo‘yicha dizayner allaqachon tanlangan");
    if (proposal.status !== "pending") throw new DealError("Bu ariza endi faol emas");
    if (db.contracts.some((c) => c.briefId === brief.id)) throw new DealError("Bu buyurtma bo‘yicha shartnoma bor");

    const company = db.companies.find((c) => c.userId === user.id);
    if (!company) throw new DealError("Buyurtmachi profili topilmadi");
    const designer = db.users.find((u) => u.id === proposal.designerId && u.role === "designer");
    if (!designer) throw new DealError("Dizayner topilmadi");

    const total = Math.round(proposal.price);
    if (company.balance < total)
      throw new DealError(`Balans yetarli emas: yana ${som(total - company.balance)} kerak`);

    const now = nowIso();
    const contractId = newId("ct");
    // Commission is locked now (repeat customer / talaba-junior = reduced). The customer pays exactly `total`.
    const fee = feeFor(designer.id, user.id, db);

    // 1. proposals: chosen one accepted, the rest politely declined
    proposal.status = "accepted";
    for (const p of db.proposals) {
      if (p.briefId === brief.id && p.id !== proposal.id && p.status === "pending") {
        p.status = "rejected";
        notify(
          db,
          p.designerId,
          `«${brief.title}»: ${plainName(user.name)} bu safar boshqa dizaynerni tanladi. Arizangiz uchun rahmat, sizga mos yangi buyurtmalar kutmoqda`,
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
      feePct: fee.pct,
      createdAt: now,
    });
    for (const m of splitTotal(total, planForBrief(brief))) {
      db.milestones.push({
        id: newId("m"),
        contractId,
        order: m.order,
        title: m.title,
        pct: m.pct,
        amount: m.amount,
        status: "held",
        checklist: m.checklist,
        formats: m.formats,
        stage: m.stage,
      });
    }

    notify(
      db,
      designer.id,
      `${plainName(user.name)} sizni tanladi: «${brief.title}». ${som(total)} escrow’ga tushdi, NDA imzolandi. ANDOZA komissiyasi ${fee.pct}%, har to‘lovda ushlanadi`,
      `/contracts/view?id=${contractId}`,
    );
    return { contractId, briefId: brief.id, total };
  });
  if (!("contractId" in r)) return r;

  return {
    ok: true,
    message: `Shartnoma tuzildi. ${som(r.total)} escrow’da`,
    redirectTo: `/contracts/view?id=${r.contractId}`,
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
    if (!brief) throw new DealError("Buyurtma topilmadi");
    if (brief.companyId !== user.id) throw new DealError("Bu buyurtma sizga tegishli emas");
    if (brief.status !== "open") throw new DealError("Buyurtma yopilgan, taklif yuborib bo‘lmaydi");
    const designer = db.users.find((u) => u.id === designerId && u.role === "designer");
    if (!designer) throw new DealError("Dizayner topilmadi");
    if (db.proposals.some((p) => p.briefId === brief.id && p.designerId === designer.id))
      throw new DealError(`${designer.name} allaqachon ariza yuborgan`);
    if (activeProposals(db.proposals, brief.id).length >= PROPOSAL_LIMIT)
      throw new DealError(`Buyurtmaga ${PROPOSAL_LIMIT} ta ariza yig‘ildi, yangi dizayner taklif qilib bo‘lmaydi`);

    const href = `/briefs/view?id=${brief.id}`;
    const already = db.notifications.some((n) => n.userId === designer.id && n.href === href && n.text.includes("buyurtmasiga taklif qildi"));
    if (already) return { name: designer.name, again: true };

    notify(db, designer.id, `${plainName(user.name)} sizni «${brief.title}» buyurtmasiga taklif qildi`, href);
    return { name: designer.name, again: false };
  });
  if (!("name" in r)) return r;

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
  const step = planFor(target);
  if (step && fd.getAll("check").length < step.checklist.length) return fail("Avval ro‘yxatdagi barcha bandlarni belgilang");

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
    m.fileUrl = upload.url || undefined; // "" = too large to keep in the browser; name + seal remain
    m.fileName = upload.name;
    m.sha256 = upload.sha256;
    m.note = note || undefined;
    m.submittedAt = nowIso();
    m.autoReleaseAt = addHours(m.submittedAt, AUTO_RELEASE_HOURS);
    m.autoReleased = undefined;
    m.paidAt = undefined;
    m.changeNote = undefined;

    const brief = db.briefs.find((b) => b.id === contract.briefId);
    notify(
      db,
      contract.companyId,
      `${user.name} «${m.title}» bosqichini topshirdi${brief ? ` (${brief.title})` : ""}. ${AUTO_RELEASE_HOURS} soat ichida qabul qiling yoki izoh bilan qaytaring`,
      `/contracts/view?id=${contract.id}`,
    );
    return { contractId: contract.id, title: m.title };
  });
  if (!("contractId" in r)) return r;

  return { ok: true, message: `«${r.title}» topshirildi va muhrlandi` };
}

/* ------------------------------------------------------------------ */
/* Escrow release (manual approval and the 72-hour auto-release)       */
/* ------------------------------------------------------------------ */

/**
 * Pay one submitted milestone inside a mutate(): escrow → designer.
 * When it was the last one, the contract completes: brief closed, skills verified,
 * and the work becomes a client-verified Jarayon kartasi in the designer's portfolio.
 */
function release(db: DB, m: Milestone, contract: Contract, auto: boolean): { completed: boolean } {
  const href = `/contracts/view?id=${contract.id}`;
  // Platform commission comes out of the designer's payout; the customer already paid m.amount into escrow.
  const pct = contractFeePct(contract, db);
  const { fee, net } = splitPayout(m.amount, pct);
  const feeNote = `komissiya ${pct}%: ${som(fee)}`;
  m.status = "paid";
  m.paidAt = nowIso();
  m.autoReleaseAt = undefined;
  m.autoReleased = auto || undefined;
  m.fee = fee;

  if (auto) {
    notify(db, contract.designerId, `«${m.title}»: buyurtmachi ${AUTO_RELEASE_HOURS} soatda javob bermadi, ${som(net)} sizga avtomatik o‘tdi (${feeNote})`, href);
    notify(db, contract.companyId, `«${m.title}» ${AUTO_RELEASE_HOURS} soat ichida ko‘rib chiqilmadi, ${som(m.amount)} dizaynerga avtomatik o‘tkazildi`, href);
  } else {
    notify(db, contract.designerId, `«${m.title}» qabul qilindi: ${som(net)} o‘tdi (${feeNote})`, href);
  }

  // Tikuv izi: today's cell gets one shade darker
  const designer = db.designers.find((d) => d.userId === contract.designerId);
  if (designer && designer.activity.length) {
    const last = designer.activity.length - 1;
    designer.activity[last] = Math.min(4, (designer.activity[last] ?? 0) + 1);
  }

  const all = db.milestones.filter((x) => x.contractId === contract.id);
  if (!(all.length > 0 && all.every((x) => x.status === "paid"))) return { completed: false };

  contract.status = "completed";
  const brief = db.briefs.find((b) => b.id === contract.briefId);
  if (brief) brief.status = "closed";
  const designerUser = db.users.find((u) => u.id === contract.designerId);
  const customer = db.users.find((u) => u.id === contract.companyId);

  // Mahorat pasporti: accepted work grants the brief's skills as verified badges
  if (designer && brief) {
    const fresh = brief.skills.filter((s) => !designer.verifiedSkills.includes(s));
    designer.verifiedSkills.push(...fresh);
    for (const s of brief.skills) if (!designer.skills.includes(s)) designer.skills.push(s);
    const confirmed = brief.skills.map((s) => SKILL_LABEL[s]).join(", ");
    notify(
      db,
      contract.designerId,
      fresh.length
        ? `Pasportingizga yangi belgi: ${fresh.map((s) => SKILL_LABEL[s]).join(", ")}`
        : `Shartnoma yakunlandi. ${confirmed} yana bir qabul qilingan ish bilan tasdiqlandi`,
      designerUser ? `/designers/view?slug=${designerUser.slug}` : href,
    );
  }

  // Client-verified Jarayon kartasi built from the paid milestones
  if (brief) {
    const projectId = newId("p");
    const now = nowIso();
    const approvedBy = customer?.name ?? "Buyurtmachi";
    db.projects.push({
      id: projectId,
      designerId: contract.designerId,
      title: brief.title,
      season: brief.season,
      category: brief.category,
      fabric: brief.fabric,
      client: approvedBy,
      summary: `ANDOZA shartnomasi orqali bajarildi: ${all.length} bosqich, har biri buyurtmachi tomonidan qabul qilingan va to‘langan.`,
      cover: brief.cover,
      createdAt: now,
    });
    for (const x of [...all].sort((a, b) => a.order - b.order)) {
      const step = planFor(x);
      const stage: Stage = {
        id: newId("s"),
        projectId,
        type: step?.stage ?? "sketch",
        note: x.note,
        fileUrl: x.fileUrl,
        fileName: x.fileName,
        fileType: /^data:([^;,]+)/.exec(x.fileUrl ?? "")?.[1],
        art: step?.stage === "sample" ? "studio" : "paper",
        sha256: x.sha256 ?? "",
        createdAt: x.submittedAt ?? x.paidAt ?? now,
        approvedBy,
      };
      db.stages.push(stage);
    }
    notify(db, contract.designerId, "Shartnoma portfoliongizga tasdiqlangan jarayon kartasi bo‘lib qo‘shildi", `/portfolio/view?id=${projectId}`);
  }

  notify(db, contract.companyId, `«${brief?.title ?? "Shartnoma"}» yakunlandi. Dizaynerga sharh qoldiring`, href);
  return { completed: true };
}

/**
 * Pays every submitted milestone whose review window (autoReleaseAt) has passed.
 * Called from an effect on the contract pages — a system rule, so it needs no signed-in role.
 * Returns how many milestones were released (0 = nothing written).
 */
export function releaseOverdue(now: Date = new Date()): number {
  const t = now.getTime();
  const due = (db: DB) =>
    db.milestones.filter((m) => {
      if (m.status !== "submitted" || !m.autoReleaseAt || new Date(m.autoReleaseAt).getTime() > t) return false;
      return db.contracts.some((c) => c.id === m.contractId && c.status === "active");
    });
  if (!due(readDB()).length) return 0;
  return mutate((db) => {
    // milestones of one contract in order, so completion happens on the last one
    const list = due(db).sort((a, b) => a.contractId.localeCompare(b.contractId) || a.order - b.order);
    let n = 0;
    for (const m of list) {
      const contract = db.contracts.find((c) => c.id === m.contractId && c.status === "active");
      if (!contract || m.status !== "submitted") continue;
      release(db, m, contract, true);
      n++;
    }
    return n;
  });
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

    const { completed } = release(db, m, contract, false);
    return { contractId: contract.id, amount: m.amount, completed };
  });
  if (!("contractId" in r)) return r;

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

    // Money stays in escrow. The previous file, seal and designer note remain visible; the comment goes to changeNote.
    m.status = "held";
    m.changeNote = note;
    m.returnedAt = nowIso();
    m.autoReleaseAt = undefined; // the clock restarts when the designer resubmits
    notify(db, contract.designerId, `«${m.title}» izoh bilan qaytarildi: ${note.length > 90 ? `${note.slice(0, 90)}…` : note}`, `/contracts/view?id=${contract.id}`);
    return { contractId: contract.id, title: m.title };
  });
  if (!("contractId" in r)) return r;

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
    if (db.reviews.some((x) => x.contractId === contract.id && isAboutDesigner(x))) throw new DealError("Sharh allaqachon qoldirilgan");

    db.reviews.push({
      id: newId("r"),
      contractId: contract.id,
      designerId: contract.designerId,
      companyId: user.id,
      author: "company",
      rating,
      text,
      createdAt: nowIso(),
    });
    const designerUser = db.users.find((u) => u.id === contract.designerId);
    notify(db, contract.designerId, `${plainName(user.name)} sizga ${"★".repeat(rating)} sharh qoldirdi`, designerUser ? `/designers/view?slug=${designerUser.slug}&tab=sharhlar` : `/contracts/view?id=${contract.id}`);
    return { contractId: contract.id, slug: designerUser?.slug };
  });
  if (!("contractId" in r)) return r;

  return { ok: true, message: "Rahmat! Sharh dizayner profiliga qo‘shildi" };
}

/* ------------------------------------------------------------------ */
/* Designer → rate the customer (payment discipline, brief clarity)    */
/* ------------------------------------------------------------------ */

export async function reviewCustomer(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await actor("designer");
  if (!isUser(user)) return user;
  const contractId = str(fd, "contractId");
  const rating = int(fd, "rating");
  const text = str(fd, "text");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Bahoni tanlang (1–5)");
  if (text.length < 10) return fail("Bir-ikki jumla yozing: to‘lov va buyurtma qanday bo‘ldi");
  if (text.length > 1000) return fail("Sharh 1000 belgidan oshmasin");

  const r = run((db) => {
    const contract = db.contracts.find((c) => c.id === contractId);
    if (!contract) throw new DealError("Shartnoma topilmadi");
    if (contract.designerId !== user.id) throw new DealError("Bu shartnoma sizga tegishli emas");
    if (contract.status !== "completed") throw new DealError("Baho shartnoma yakunlangach qoldiriladi");
    if (db.reviews.some((x) => x.contractId === contract.id && isAboutCompany(x))) throw new DealError("Siz allaqachon baho qoldirgansiz");

    db.reviews.push({
      id: newId("r"),
      contractId: contract.id,
      designerId: user.id,
      companyId: contract.companyId,
      author: "designer",
      rating,
      text,
      createdAt: nowIso(),
    });
    notify(db, contract.companyId, `${user.name} siz bilan ishlashni ${"★".repeat(rating)} baholadi: to‘lov intizomi va buyurtma aniqligi`, `/contracts/view?id=${contract.id}`);
    return { contractId: contract.id };
  });
  if (!("contractId" in r)) return r;

  return { ok: true, message: "Rahmat! Baho buyurtmachi profiliga qo‘shildi" };
}
