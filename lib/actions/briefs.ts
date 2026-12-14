import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { rankDesigners } from "@/lib/match";
import { CATEGORIES, LEVEL_LABEL, SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import { dateUz, somRange } from "@/lib/format";
import type { ActionResult, Brief, DB, Skill, Style } from "@/lib/types";
import { normalizeUz, parseBriefHeuristic } from "@/lib/ai/heuristic";
import { SEASON_HINT, SKILL_KEYS, STYLE_KEYS, estimateBudget, formatQty, pickCover, sanitizeDraft, todayIso, validateDraft } from "@/lib/ai/draft";
import { aiBrief, aiMode } from "@/lib/ai/client";
import type { AiBriefResponse } from "@/lib/ai/contract";
import type { BriefDraft, BriefQuestion, DraftField, Evidence, MatchPreview, ParsedBrief, QuestionField } from "@/lib/ai/types";

// Smart Brief actions (browser-only static build): parse a sentence, preview
// matching designers for a draft, publish the brief.
// Parsing: Gemini (through the AI proxy, or a demo key saved in this browser) when
// configured; on any AI error, or when AI is off, the offline Uzbek parser answers.

const MAX_TEXT = 600;

async function requireCompany() {
  const user = await getCurrentUser();
  if (!user || user.role !== "company") throw new Error("Faqat buyurtmachi hisobi uchun");
  return user;
}

/** One sentence → structured draft: Gemini when configured, else (or on error) the offline parser. */
export async function parseBriefAction(text: string): Promise<ParsedBrief> {
  await requireCompany();
  const clean = String(text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  if (clean.length < 3) {
    return { fields: {}, filled: [], estimated: [], questions: [], evidence: [], source: "heuristic", ms: 0 };
  }
  if (aiMode() === "off") return parseBriefHeuristic(clean);

  const today = todayIso();
  const t0 = Date.now();
  const res = await aiBrief({ text: clean, today });
  if (!res.ok) return { ...parseBriefHeuristic(clean), fallbackReason: res.message };
  try {
    const parsed = fromGemini(clean, res, today, Date.now() - t0);
    if (parsed.filled.length) return parsed;
    return { ...parseBriefHeuristic(clean), fallbackReason: "AI matndan birorta maydon topa olmadi." };
  } catch {
    return { ...parseBriefHeuristic(clean), fallbackReason: "AI javobini o‘qib bo‘lmadi." };
  }
}

/* ---------------- Gemini answer → ParsedBrief ---------------- */

const AI_FIELDS: DraftField[] = [
  "title",
  "category",
  "season",
  "fabric",
  "quantity",
  "sizes",
  "deadline",
  "deliverables",
  "budgetFrom",
  "budgetTo",
  "skills",
  "styles",
  "sampleBy",
];
/** Question fields the Smart Brief form knows how to apply (see answer() in smart-brief.tsx). */
const ANSWERABLE: QuestionField[] = ["budget", "quantity", "sampleBy", "deadline", "category", "fabric", "sizes"];

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const pos = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
const uniq = <T,>(xs: T[]) => Array.from(new Set(xs));
const isCategory = (v: string) => (CATEGORIES as readonly string[]).includes(v);

/** Human value for the "reading" view, e.g. "SS27 · bahor–yoz", "500 dona", "31-may, 2027". */
function readable(field: DraftField, f: Partial<BriefDraft>, quote: string): string {
  const q = normalizeUz(quote);
  const pick = <K extends string>(keys: K[], label: Record<K, string>) =>
    keys.find((k) => q.includes(normalizeUz(label[k]).slice(0, 5)) || q.includes(k.slice(0, 5)));
  switch (field) {
    case "title":
    case "category":
    case "fabric":
      return String(f[field] ?? "");
    case "season":
      return f.season ? `${f.season} · ${SEASON_HINT[f.season.slice(0, 2)] ?? ""}`.replace(/ · $/, "") : "";
    case "quantity":
      return f.quantity ? `${formatQty(f.quantity)} dona` : "";
    case "sizes": {
      const z = f.sizes ?? [];
      return z.length > 1 ? `${z[0]}–${z[z.length - 1]}` : (z[0] ?? "");
    }
    case "deadline":
      return f.deadline ? dateUz(f.deadline) : "";
    case "deliverables":
      return (f.deliverables ?? []).join(", ");
    case "budgetFrom":
    case "budgetTo":
      return f.budgetTo ? somRange(f.budgetFrom ?? f.budgetTo, f.budgetTo) : "";
    case "skills": {
      const hit = pick(f.skills ?? [], SKILL_LABEL);
      return hit ? SKILL_LABEL[hit] : (f.skills ?? []).map((k) => SKILL_LABEL[k]).join(", ");
    }
    case "styles": {
      const hit = pick(f.styles ?? [], STYLE_LABEL);
      return hit ? STYLE_LABEL[hit] : (f.styles ?? []).map((k) => STYLE_LABEL[k]).join(", ");
    }
    case "sampleBy":
      return f.sampleBy === "company" ? "O‘z sexida" : f.sampleBy === "partner" ? "ANDOZA hamkor sexi" : "";
    default:
      return "";
  }
}

function validOption(field: QuestionField, value: string, today: string): boolean {
  switch (field) {
    case "budget":
      return /^\d+-\d+$/.test(value);
    case "quantity":
      return /^\d+$/.test(value) && Number(value) > 0;
    case "deadline":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && value > today;
    case "category":
      return isCategory(value);
    case "sampleBy":
      return value === "company" || value === "partner";
    default:
      return value.length > 0;
  }
}

/** Keeps only values the form accepts; fields appear only when Gemini actually filled them. */
function fromGemini(text: string, res: AiBriefResponse, today: string, ms: number): ParsedBrief {
  const b = res.brief;
  const fields: Partial<BriefDraft> = {};
  const filled: DraftField[] = [];
  const set = <K extends DraftField>(k: K, v: BriefDraft[K]) => {
    fields[k] = v;
    if (!filled.includes(k)) filled.push(k);
  };
  const list = (v: unknown, max: number, len: number) =>
    Array.isArray(v) ? uniq(v.map((x) => txt(x, len)).filter(Boolean)).slice(0, max) : [];

  const category = txt(b.category, 60);
  if (isCategory(category)) set("category", category);
  const season = txt(b.season, 8).toUpperCase();
  if (/^(SS|AW)\d{2}$/.test(season)) set("season", season);
  const fabric = txt(b.fabric, 60);
  if (fabric) set("fabric", fabric);
  const quantity = Math.min(pos(b.quantity), 1_000_000);
  if (quantity) set("quantity", quantity);
  const sizes = list(b.sizes, 12, 12);
  if (sizes.length) set("sizes", sizes);
  const deadline = txt(b.deadline, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline) && deadline > today) set("deadline", deadline);
  const deliverables = list(b.deliverables, 10, 48);
  if (deliverables.length) set("deliverables", deliverables);
  const skills = uniq((Array.isArray(b.skills) ? b.skills : []).filter((k): k is Skill => SKILL_KEYS.includes(k as Skill)));
  if (skills.length) set("skills", skills);
  const styles = uniq((Array.isArray(b.styles) ? b.styles : []).filter((k): k is Style => STYLE_KEYS.includes(k as Style))).slice(0, 3);
  if (styles.length) set("styles", styles);
  if (b.sampleBy === "company" || b.sampleBy === "partner") set("sampleBy", b.sampleBy);

  // budget: stated by the customer, a model estimate, or our market estimate
  const estimated: DraftField[] = [];
  let from = pos(b.budgetFrom);
  let to = pos(b.budgetTo);
  if (from || to) {
    from ||= to;
    to ||= from;
    const modelGuess = Array.isArray(b.estimated) && b.estimated.some((f) => f === "budgetFrom" || f === "budgetTo");
    if (modelGuess) {
      fields.budgetFrom = Math.min(from, to);
      fields.budgetTo = Math.max(from, to);
      estimated.push("budgetFrom", "budgetTo");
    } else {
      set("budgetFrom", Math.min(from, to));
      set("budgetTo", Math.max(from, to));
    }
  } else if (fields.category) {
    const m = estimateBudget(fields.category, fields.deliverables ?? [], quantity);
    fields.budgetFrom = m.from;
    fields.budgetTo = m.to;
    estimated.push("budgetFrom", "budgetTo");
  }

  const title = txt(b.title, 90) || (fields.category ? `${fields.category}${quantity > 1 ? ` · ${formatQty(quantity)} dona` : ""}` : "");
  if (title) set("title", title);
  if (fields.category) set("cover", pickCover(fields.category, fabric));

  // evidence: locate each quote in the sentence (exact, then apostrophe/case-insensitive)
  const norm = normalizeUz(text);
  const evidence: Evidence[] = [];
  for (const e of Array.isArray(b.evidence) ? b.evidence : []) {
    const field = e?.field as DraftField;
    const quote = txt(e?.quote, 160);
    if (!quote || !AI_FIELDS.includes(field) || !filled.includes(field)) continue;
    let start = text.indexOf(quote);
    if (start < 0 && norm.length === text.length) start = norm.indexOf(normalizeUz(quote));
    const result = readable(field, fields, quote);
    const logical: DraftField = field === "budgetFrom" ? "budgetTo" : field;
    if (!result || evidence.some((x) => x.field === logical && x.start === start)) continue;
    evidence.push({ field: logical, quote: start >= 0 ? text.slice(start, start + quote.length) : quote, start, result });
  }
  evidence.sort((x, y) => x.start - y.start);

  // clarifying questions the form can apply in one click
  const questions: BriefQuestion[] = [];
  for (const q of Array.isArray(b.questions) ? b.questions : []) {
    const field = q?.field as QuestionField;
    const qText = txt(q?.text, 200);
    if (!qText || !ANSWERABLE.includes(field) || questions.some((x) => x.field === field)) continue;
    const options = (Array.isArray(q.options) ? q.options : [])
      .map((o) => ({ label: txt(o?.label, 40), value: txt(o?.value, 60) }))
      .filter((o) => o.label && validOption(field, o.value, today))
      .slice(0, 4);
    if (options.length) questions.push({ field, text: qText, options });
  }

  return {
    fields,
    filled,
    estimated,
    questions: questions.slice(0, 3),
    evidence,
    source: "gemini",
    ms,
    model: res.mock ? `${res.model} · mock` : res.model,
  };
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
