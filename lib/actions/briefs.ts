import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { rankDesigners } from "@/lib/match";
import { LEVEL_LABEL, SKILL_LABEL } from "@/lib/labels";
import type { ActionResult, Brief, DB } from "@/lib/types";
import { parseBriefHeuristic } from "@/lib/ai/heuristic";
import { sanitizeDraft, validateDraft } from "@/lib/ai/draft";
import type { BriefDraft, MatchPreview, ParsedBrief } from "@/lib/ai/types";

// Smart Brief actions (browser-only static build): parse a sentence with the
// offline Uzbek parser, preview matching designers for a draft, publish the brief.
// There is no server, so no AI API key can be kept secret: parsing is fully local.

const MAX_TEXT = 600;

async function requireCompany() {
  const user = await getCurrentUser();
  if (!user || user.role !== "company") throw new Error("Faqat buyurtmachi hisobi uchun");
  return user;
}

/** One sentence → structured draft, parsed in the browser by the offline Uzbek parser. */
export async function parseBriefAction(text: string): Promise<ParsedBrief> {
  await requireCompany();
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  if (clean.length < 3) {
    return { fields: {}, filled: [], estimated: [], questions: [], evidence: [], source: "heuristic", ms: 0 };
  }
  return parseBriefHeuristic(clean);
}

function draftToBrief(d: BriefDraft, companyId: string): Brief {
  return {
    id: "draft",
    companyId,
    title: d.title || "Yangi buyurtma",
    category: d.category,
    season: d.season,
    fabric: d.fabric || "—",
    quantity: d.quantity,
    sizes: d.sizes,
    deadline: d.deadline,
    deliverables: d.deliverables,
    budgetFrom: d.budgetFrom,
    budgetTo: d.budgetTo,
    skills: d.skills,
    styles: d.styles,
    sampleBy: d.sampleBy,
    ipOwner: d.ipOwner,
    status: "open",
    cover: d.cover,
    aiFilled: false,
    createdAt: nowIso(),
  };
}

function toPreview(db: DB, designerId: string, score: number, reasons: string[]): MatchPreview | null {
  const user = db.users.find((u) => u.id === designerId);
  const profile = db.designers.find((p) => p.userId === designerId);
  if (!user || !profile) return null;
  return {
    designerId,
    slug: user.slug,
    name: user.name,
    hue: user.hue,
    title: profile.title,
    level: LEVEL_LABEL[profile.level],
    city: user.city,
    available: profile.available,
    score,
    reasons: reasons.filter((r) => !r.startsWith("Muddatga")).slice(0, 2),
    verified: profile.verifiedSkills.map((s) => SKILL_LABEL[s]).slice(0, 3),
  };
}

/** Top 3 designers for a draft brief, using the deterministic match formula. */
export async function previewMatches(draft: Partial<BriefDraft>): Promise<MatchPreview[]> {
  const user = await requireCompany();
  const db = readDB();
  const brief = draftToBrief(sanitizeDraft(draft ?? {}), user.id);
  return rankDesigners(brief, db)
    .slice(0, 3)
    .map((r) => toPreview(db, r.designerId, r.match.score, r.match.reasons))
    .filter((x): x is MatchPreview => x !== null);
}

function list(fd: FormData, key: string): string[] {
  return fd
    .getAll(key)
    .map((v) => String(v))
    .filter(Boolean);
}

/** Publish the brief, notify the 3 best-matching designers, go to the brief page. */
export async function createBrief(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "company") return { ok: false, message: "Buyurtma e’lon qilish uchun buyurtmachi sifatida kiring." };

  const draft = sanitizeDraft({
    title: String(fd.get("title") ?? ""),
    category: String(fd.get("category") ?? ""),
    season: String(fd.get("season") ?? ""),
    fabric: String(fd.get("fabric") ?? ""),
    quantity: Number(fd.get("quantity") ?? 0),
    sizes: list(fd, "sizes"),
    deadline: String(fd.get("deadline") ?? ""),
    deliverables: list(fd, "deliverables"),
    budgetFrom: Number(fd.get("budgetFrom") ?? 0),
    budgetTo: Number(fd.get("budgetTo") ?? 0),
    skills: list(fd, "skills") as BriefDraft["skills"],
    styles: list(fd, "styles") as BriefDraft["styles"],
    sampleBy: fd.get("sampleBy") === "company" ? "company" : "partner",
    ipOwner: fd.get("ipOwner") === "dizayner" ? "dizayner" : "buyurtmachi",
    cover: String(fd.get("cover") ?? "") as BriefDraft["cover"],
  });
  const error = validateDraft(draft);
  if (error) return { ok: false, message: error };

  const rawText = String(fd.get("rawText") ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  const aiFilled = fd.get("aiFilled") === "1" && rawText.length > 0;

  const { id, notified } = mutate((db) => {
    const brief: Brief = {
      ...draftToBrief(draft, user.id),
      id: newId("b"),
      title: draft.title,
      fabric: draft.fabric || "—",
      rawText: aiFilled ? rawText : undefined,
      aiFilled,
      status: "open",
      createdAt: nowIso(),
    };
    db.briefs.push(brief);
    const top = rankDesigners(brief, db).slice(0, 3);
    for (const t of top) {
      db.notifications.push({
        id: newId("n"),
        userId: t.designerId,
        text: `Yangi buyurtma sizga ${t.match.score}% mos: «${brief.title}»`,
        href: `/briefs/view?id=${brief.id}`,
        read: false,
        createdAt: nowIso(),
      });
    }
    return { id: brief.id, notified: top.length };
  });

  return {
    ok: true,
    message: notified ? `Buyurtma e’lon qilindi. ${notified} ta eng mos dizaynerga xabar yuborildi.` : "Buyurtma e’lon qilindi.",
    redirectTo: `/briefs/view?id=${id}`,
  };
}
