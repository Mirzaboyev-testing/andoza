import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { saveUpload, type SavedFile } from "@/lib/uploads";
import { CATEGORIES, SKILL_LABEL, STAGE_LABEL, STAGE_ORDER } from "@/lib/labels";
import { shortHash, som, stamp } from "@/lib/format";
import { feeFor } from "@/lib/rules";
import type { ActionResult, ArtVariant, Role, ServicePackage, Skill, Stage, StageType, User } from "@/lib/types";
import { plainName, planFromDeliverables, splitTotal } from "@/components/deal/plan";
import { COVER_OPTIONS, DAY_MS, SEASONS, TIER_LABEL, defaultPackages, seasonFor } from "@/components/portfolio/options";

// Ko‘rsat module: Process Cards (Jarayon kartasi), stage uploads with the
// authorship seal, designer profile edits and brief invitations.
// Static build: these run in the browser against the localStorage store.

async function signedInAs(role: Role): Promise<User | null> {
  const user = await getCurrentUser();
  return user && user.role === role ? user : null;
}

const NEED_DESIGNER: ActionResult = { ok: false, message: "Bu amal faqat dizayner uchun" };
const NEED_COMPANY: ActionResult = { ok: false, message: "Bu amal faqat buyurtmachi uchun" };

function text(fd: FormData, key: string, max = 200): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** "6,5" (mln) -> 6 500 000, rounded to 100 000 so‘m. NaN when empty/invalid. */
function mln(fd: FormData, key: string): number {
  const raw = text(fd, key, 20).replace(/\s/g, "").replace(",", ".");
  if (!raw) return Number.NaN;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n * 10) * 100_000 : Number.NaN;
}

/* ---------------- createProject ---------------- */

export async function createProject(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("designer");
  if (!me) return NEED_DESIGNER;
  const title = text(fd, "title", 80);
  const season = text(fd, "season", 8);
  const category = text(fd, "category", 60);
  const fabric = text(fd, "fabric", 80);
  const client = text(fd, "client", 80);
  const summary = text(fd, "summary", 600);
  const cover = text(fd, "cover", 20) as ArtVariant;

  if (title.length < 3) return { ok: false, message: "Loyiha nomini yozing (kamida 3 harf)" };
  if (!(SEASONS as readonly string[]).includes(season)) return { ok: false, message: "Mavsumni tanlang" };
  if (!(CATEGORIES as readonly string[]).includes(category)) return { ok: false, message: "Toifani tanlang" };
  if (!COVER_OPTIONS.some((c) => c.variant === cover)) return { ok: false, message: "Muqova uchun suratni tanlang" };

  const id = mutate((db) => {
    const pid = newId("p");
    db.projects.push({
      id: pid,
      designerId: me.id,
      title,
      season,
      category,
      fabric: fabric || undefined,
      client: client || undefined,
      summary: summary || undefined,
      cover,
      createdAt: nowIso(),
    });
    return pid;
  });

  return { ok: true, message: "Jarayon kartasi ochildi. Birinchi bosqichni yuklang", redirectTo: `/portfolio/view?id=${id}` };
}

/* ---------------- addStage (upload + Mualliflik muhri) ---------------- */

export async function addStage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("designer");
  if (!me) return NEED_DESIGNER;
  const projectId = text(fd, "projectId", 40);
  const type = text(fd, "type", 20) as StageType;
  const note = text(fd, "note", 500);

  if (!STAGE_ORDER.includes(type)) return { ok: false, message: "Bosqich noma’lum" };
  const db = readDB();
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return { ok: false, message: "Loyiha topilmadi" };
  if (project.designerId !== me.id) return { ok: false, message: "Bosqichni faqat loyiha muallifi yuklaydi" };
  if (db.stages.some((s) => s.projectId === projectId && s.type === type)) {
    return { ok: false, message: `«${STAGE_LABEL[type]}» bosqichi allaqachon muhrlangan` };
  }

  const file = fd.get("file");
  let saved: SavedFile | null;
  try {
    saved = await saveUpload(file instanceof File ? file : null);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Faylni saqlab bo‘lmadi" };
  }
  if (!saved) return { ok: false, message: "Faylni tanlang" };
  const sealed = saved;

  // The seal protects authorship: the same file cannot be sealed by someone else.
  const clash = db.stages.find((s) => {
    if (s.sha256 !== sealed.sha256) return false;
    const owner = db.projects.find((p) => p.id === s.projectId)?.designerId;
    return owner !== undefined && owner !== me.id;
  });
  if (clash) {
    const ownerId = db.projects.find((p) => p.id === clash.projectId)?.designerId;
    const ownerName = db.users.find((u) => u.id === ownerId)?.name ?? "boshqa muallif";
    return { ok: false, message: `Bu fayl ${stamp(clash.createdAt)} da ${ownerName} nomiga muhrlangan` };
  }

  const result = mutate((d) => {
    if (d.stages.some((s) => s.projectId === projectId && s.type === type)) return null;
    const stage: Stage = {
      id: newId("st"),
      projectId,
      type,
      note: note || undefined,
      fileUrl: sealed.url || undefined,
      fileName: sealed.name,
      fileType: sealed.type,
      sha256: sealed.sha256,
      createdAt: nowIso(),
    };
    d.stages.push(stage);
    // Tikuv izi: today's cell gets one shade darker.
    const profile = d.designers.find((p) => p.userId === me.id);
    if (profile) {
      while (profile.activity.length < 182) profile.activity.push(0);
      profile.activity[181] = Math.min(4, (profile.activity[181] ?? 0) + 1);
    }
    return { done: d.stages.filter((s) => s.projectId === projectId).length };
  });
  if (!result) return { ok: false, message: `«${STAGE_LABEL[type]}» bosqichi allaqachon muhrlangan` };

  return {
    ok: true,
    message:
      result.done >= STAGE_ORDER.length
        ? "Jarayon kartasi to‘liq: 7 / 7 bosqich muhrlandi"
        : `«${STAGE_LABEL[type]}» muhrlandi · SHA-256 ${shortHash(sealed.sha256)}`,
  };
}

/* ---------------- updateProfile ---------------- */

export async function updateProfile(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("designer");
  if (!me) return NEED_DESIGNER;
  const title = text(fd, "title", 80);
  const bio = text(fd, "bio", 400);
  const city = text(fd, "city", 40);
  const rateFrom = mln(fd, "rateFrom");
  const rateTo = mln(fd, "rateTo");
  const available = fd.get("available") === "on";
  const picked = fd
    .getAll("skills")
    .map(String)
    .filter((s): s is Skill => Object.hasOwn(SKILL_LABEL, s));

  if (title.length < 2) return { ok: false, message: "Mutaxassislikni yozing" };
  if (city.length < 2) return { ok: false, message: "Shaharni yozing" };
  if (!(rateFrom > 0) || !(rateTo > 0)) return { ok: false, message: "Loyiha narxini mln so‘mda kiriting" };
  if (rateFrom > rateTo) return { ok: false, message: "«dan» narxi «gacha» narxidan katta bo‘lmasin" };

  // Xizmat paketlari: price / days / deliverables (titles and tiers stay fixed).
  let packages: ServicePackage[] | undefined;
  if (fd.has("pk_asosiy_price")) {
    const current = readDB().designers.find((p) => p.userId === me.id);
    const base = current?.packages?.length ? current.packages : defaultPackages(me.id, rateFrom, current?.specialties);
    const parsed = parsePackages(fd, base);
    if (typeof parsed === "string") return { ok: false, message: parsed };
    packages = parsed;
  }

  const ok = mutate((db) => {
    const user = db.users.find((u) => u.id === me.id);
    const profile = db.designers.find((p) => p.userId === me.id);
    if (!user || !profile) return false;
    user.bio = bio || undefined;
    user.city = city;
    profile.title = title;
    profile.rateFrom = rateFrom;
    profile.rateTo = rateTo;
    profile.available = available;
    if (packages) profile.packages = packages;
    // Verified badges always stay listed; editing never grants a badge.
    const keep = new Set<Skill>([...profile.verifiedSkills, ...picked]);
    profile.skills = (Object.keys(SKILL_LABEL) as Skill[]).filter((s) => keep.has(s));
    return true;
  });
  if (!ok) return { ok: false, message: "Profil topilmadi" };

  return { ok: true, message: "Profil yangilandi" };
}

function parsePackages(fd: FormData, base: ServicePackage[]): ServicePackage[] | string {
  const out: ServicePackage[] = [];
  for (const pkg of base) {
    const label = TIER_LABEL[pkg.tier];
    const price = mln(fd, `pk_${pkg.tier}_price`);
    const days = Number(text(fd, `pk_${pkg.tier}_days`, 6));
    const items = text(fd, `pk_${pkg.tier}_items`, 900)
      .split(/\r?\n/)
      .map((x) => x.replace(/^[\s\-•·✓]+/, "").trim().slice(0, 80))
      .filter(Boolean);
    if (!(price >= 100_000) || price > 500_000_000) return `«${label}» paketi narxini mln so‘mda kiriting (0,1–500)`;
    if (!Number.isInteger(days) || days < 1 || days > 120) return `«${label}» paketi muddati 1–120 kun bo‘lsin`;
    if (!items.length) return `«${label}» paketiga kamida bitta natija yozing`;
    if (items.length > 8) return `«${label}» paketida 8 tadan ko‘p natija bo‘lmasin`;
    out.push({ ...pkg, price, days, deliverables: items });
  }
  return out;
}

/* ---------------- orderPackage (customer buys a fixed-price package) ---------------- */

export async function orderPackage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("company");
  if (!me) return NEED_COMPANY;
  const designerId = text(fd, "designerId", 40);
  const packageId = text(fd, "packageId", 80);

  const snapshot = readDB();
  const designer = snapshot.users.find((u) => u.id === designerId && u.role === "designer");
  const profile = snapshot.designers.find((p) => p.userId === designerId);
  const pkg = profile?.packages?.find((p) => p.id === packageId);
  const company = snapshot.companies.find((c) => c.userId === me.id);
  if (!designer || !profile) return { ok: false, message: "Dizayner topilmadi" };
  if (!pkg) return { ok: false, message: "Paket topilmadi yoki o‘zgargan, sahifani yangilang" };
  if (!company) return { ok: false, message: "Buyurtmachi profili topilmadi" };
  const total = Math.round(pkg.price);
  if (company.balance < total) return { ok: false, message: `Balans yetarli emas: yana ${som(total - company.balance)} kerak` };

  const contractId = mutate((db) => {
    const wallet = db.companies.find((c) => c.userId === me.id);
    if (!wallet || wallet.balance < total) return null;
    const now = nowIso();
    const due = new Date(Date.now() + pkg.days * DAY_MS);
    const recent = db.projects
      .filter((p) => p.designerId === designerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const styles = [...profile.styleDna].sort((a, b) => b.pct - a.pct).map((x) => x.style);
    const briefId = newId("b");
    const proposalId = newId("pr");
    const ctId = newId("ct");

    // 1. a brief that is already in work (no public feed, no competing proposals)
    db.briefs.push({
      id: briefId,
      companyId: me.id,
      title: `${pkg.title} · ${designer.name}`,
      category: recent?.category ?? "Kapsula kolleksiya",
      season: seasonFor(due),
      fabric: recent?.fabric ?? "Kelishiladi",
      quantity: 1,
      sizes: [],
      deadline: due.toISOString().slice(0, 10),
      deliverables: [...pkg.deliverables],
      budgetFrom: total,
      budgetTo: total,
      skills: profile.verifiedSkills.slice(0, 3),
      styles,
      sampleBy: "company",
      ipOwner: "buyurtmachi",
      status: "in_progress",
      cover: profile.covers[0] ?? "studio",
      aiFilled: false,
      createdAt: now,
    });
    // 2. the package itself is the accepted proposal
    db.proposals.push({
      id: proposalId,
      briefId,
      designerId,
      price: total,
      days: pkg.days,
      message: `«${pkg.title}» paketi (${TIER_LABEL[pkg.tier]}): ${pkg.deliverables.join(", ")}`,
      status: "accepted",
      createdAt: now,
    });
    // 3. money: customer wallet → escrow, split 30 / 40 / 30, NDA signed automatically
    wallet.balance -= total;
    db.contracts.push({
      id: ctId,
      briefId,
      proposalId,
      designerId,
      companyId: me.id,
      total,
      status: "active",
      ndaSigned: true,
      feePct: feeFor(designerId, me.id, db).pct,
      createdAt: now,
    });
    // milestones follow what this package promises, not the factory tech-pack plan
    for (const m of splitTotal(total, planFromDeliverables(pkg.deliverables))) {
      db.milestones.push({
        id: newId("m"),
        contractId: ctId,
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
    db.notifications.push({
      id: newId("n"),
      userId: designerId,
      text: `${plainName(me.name)} «${pkg.title}» paketingizni buyurtma qildi. ${som(total)} escrow’ga tushdi, NDA imzolandi`,
      href: `/contracts/view?id=${ctId}`,
      read: false,
      createdAt: now,
    });
    return ctId;
  });
  if (!contractId) return { ok: false, message: "Balans yetarli emas" };

  return { ok: true, message: `Paket buyurtma qilindi. ${som(total)} escrow’da`, redirectTo: `/contracts/view?id=${contractId}` };
}

/* ---------------- requestMentorReview ---------------- */

export async function requestMentorReview(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("designer");
  if (!me) return NEED_DESIGNER;
  const projectId = text(fd, "projectId", 40);
  const request = text(fd, "request", 400);
  if (request.length < 10) return { ok: false, message: "Savolni batafsilroq yozing (kamida 10 harf)" };

  const db = readDB();
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) return { ok: false, message: "Loyiha topilmadi" };
  if (project.designerId !== me.id) return { ok: false, message: "Ko‘rikni faqat loyiha muallifi so‘raydi" };
  if (db.mentorReviews.some((m) => m.projectId === projectId && m.status === "requested")) {
    return { ok: false, message: "Bu karta uchun so‘rov allaqachon yuborilgan" };
  }

  const created = mutate((d) => {
    if (d.mentorReviews.some((m) => m.projectId === projectId && m.status === "requested")) return false;
    d.mentorReviews.push({ id: newId("mr"), designerId: me.id, projectId, request, status: "requested", createdAt: nowIso() });
    return true;
  });
  if (!created) return { ok: false, message: "Bu karta uchun so‘rov allaqachon yuborilgan" };

  return { ok: true, message: "So‘rov yuborildi. Senior mentor kartangizni ko‘rib chiqadi" };
}

/* ---------------- inviteToBrief ---------------- */

export async function inviteToBrief(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = await signedInAs("company");
  if (!me) return NEED_COMPANY;
  const designerId = text(fd, "designerId", 40);
  const briefId = text(fd, "briefId", 40);
  const message = text(fd, "message", 120);
  if (!briefId) return { ok: false, message: "Buyurtmani tanlang" };

  const db = readDB();
  const brief = db.briefs.find((b) => b.id === briefId);
  if (!brief || brief.companyId !== me.id) return { ok: false, message: "Buyurtma topilmadi" };
  if (brief.status !== "open") return { ok: false, message: "Bu buyurtma endi ochiq emas" };
  const designer = db.users.find((u) => u.id === designerId && u.role === "designer");
  if (!designer) return { ok: false, message: "Dizayner topilmadi" };
  if (db.proposals.some((p) => p.briefId === briefId && p.designerId === designerId)) {
    return { ok: false, message: `${designer.name} bu buyurtmaga taklif yuborib bo‘lgan` };
  }
  const href = `/briefs/view?id=${brief.id}`;
  if (db.notifications.some((n) => n.userId === designerId && n.href === href && n.text.includes("taklif qildi"))) {
    return { ok: false, message: `${designer.name} bu buyurtmaga allaqachon taklif qilingan` };
  }

  mutate((d) => {
    d.notifications.push({
      id: newId("n"),
      userId: designerId,
      text: `${me.name} sizni «${brief.title}» buyurtmasiga taklif qildi${message ? `: «${message}»` : ""}`,
      href,
      read: false,
      createdAt: nowIso(),
    });
  });

  return { ok: true, message: `Taklif yuborildi: ${designer.name}` };
}
