import type { ArtVariant, Skill, Style } from "../types";
import { CATEGORIES, SKILL_LABEL, STYLE_LABEL } from "../labels";
import type { BriefDraft } from "./types";

// Pure helpers for the Smart Brief draft: options, defaults, market estimate,
// sanitising and validation. Pure: runs anywhere.

export const SKILL_KEYS = Object.keys(SKILL_LABEL) as [Skill, ...Skill[]];
export const STYLE_KEYS = Object.keys(STYLE_LABEL) as [Style, ...Style[]];

export const COVER_OPTIONS: ArtVariant[] = [
  "silk",
  "linen",
  "knit",
  "studio",
  "ikat",
  "ikatDress",
  "trio",
  "look",
  "denim",
  "weave",
  "pleat",
  "paper",
];

export const COVER_LABEL: Record<ArtVariant, string> = {
  silk: "Shoyi",
  linen: "Zig‘ir",
  knit: "Trikotaj",
  studio: "Palto",
  ikat: "Atlas",
  ikatDress: "Atlas libos",
  trio: "Kapsula",
  look: "Lookbook",
  denim: "Denim",
  weave: "Jun",
  pleat: "Plisse",
  paper: "Andoza",
};

export const ADULT_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
export const KIDS_SIZES = ["86", "92", "98", "104", "110", "116", "122", "128"];
export const INDIVIDUAL_SIZE = "Individual";

export const DELIVERABLE_SUGGESTIONS = [
  "Moodboard",
  "3 eskiz",
  "Texnik chizma",
  "Tech pack",
  "Andoza (DXF)",
  "Grading",
  "1 namuna",
  "3D namuna (CLO)",
  "Print fayllari",
  "Lookbook",
];

export const FABRIC_SUGGESTIONS = [
  "100% paxta, poplin",
  "Paxta trikotaj",
  "Shoyi",
  "Atlas",
  "Adras",
  "Zig‘ir",
  "Jun",
  "Denim",
  "Baxmal",
  "Shifon",
  "Futer",
];

/* ---------------- dates ---------------- */

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function lastDayOf(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function todayIso(now: Date = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDaysIso(now: Date, days: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/* ---------------- seasons ---------------- */

/** Next spring/summer or autumn/winter season that has not started yet. */
export function nextSeason(code: "SS" | "AW", now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const year = code === "SS" ? (m < 3 ? y : y + 1) : m < 9 ? y : y + 1;
  return `${code}${String(year).slice(-2)}`;
}

/** Season codes offered in the form: the next four, plus the current value if unusual. */
export function seasonOptions(now: Date = new Date(), current?: string): string[] {
  const ss = nextSeason("SS", now);
  const aw = nextSeason("AW", now);
  const bump = (s: string) => `${s.slice(0, 2)}${pad(Number(s.slice(2)) + 1)}`;
  const list = [ss, aw, bump(ss), bump(aw)].sort((a, b) => seasonKey(a) - seasonKey(b));
  if (current && /^(SS|AW)\d{2}$/.test(current) && !list.includes(current)) list.unshift(current);
  return list;
}

function seasonKey(s: string): number {
  return Number(s.slice(2)) * 2 + (s.startsWith("AW") ? 1 : 0);
}

export const SEASON_HINT: Record<string, string> = { SS: "bahor–yoz", AW: "kuz–qish" };

/* ---------------- numbers ---------------- */

/** 2000 -> "2 000" (non-breaking space) */
export function formatQty(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const roundHalfMln = (x: number) => Math.max(500_000, Math.round(x / 500_000) * 500_000);

/**
 * Market estimate for a design package (so‘m), from the deliverables list.
 * Used when the company did not name a budget. The example
 * [3 eskiz, Tech pack, Grading, 1 namuna] gives 7–10 mln so‘m.
 */
export function estimateBudget(category: string, deliverables: string[], quantity: number): { from: number; to: number } {
  let base = 0;
  for (const raw of deliverables) {
    const d = raw.toLowerCase();
    const n = Number(/(\d+)/.exec(d)?.[1] ?? 1) || 1;
    if (/eskiz/.test(d)) base += Math.min(n, 20) * 500_000;
    else if (/moodboard/.test(d)) base += 1_000_000;
    else if (/trikotaj/.test(d)) base += 2_000_000;
    else if (/tech\s*-?pack/.test(d)) base += 2_500_000;
    else if (/andoza|dxf|lekalo/.test(d)) base += 2_000_000;
    else if (/grading/.test(d)) base += 1_500_000;
    else if (/3d|clo/.test(d)) base += 2_000_000;
    else if (/namuna/.test(d)) base += Math.min(n, 10) * 2_000_000;
    else if (/obraz/.test(d)) base += Math.min(n, 40) * 250_000;
    else if (/syomka/.test(d)) base += 1_500_000;
    else if (/kashta/.test(d)) base += 3_000_000;
    else if (/ta print/.test(d)) base += Math.min(n, 30) * 400_000;
    else if (/print/.test(d)) base += 1_500_000;
    else if (/rang/.test(d)) base += 600_000;
    else if (/lookbook/.test(d)) base += 2_000_000;
    else if (/chizma/.test(d)) base += 800_000;
    else base += 800_000;
  }
  if (!base) base = 5_000_000;
  const mult: Record<string, number> = {
    "To‘y libosi": 1.6,
    "Milliy libos": 1.3,
    "Ustki kiyim": 1.2,
    "Bolalar kiyimi": 0.9,
  };
  base *= mult[category] ?? 1;
  if (quantity >= 2000) base *= 1.1;
  return { from: roundHalfMln(base * 0.95), to: roundHalfMln(base * 1.35) };
}

/* ---------------- cover ---------------- */

export function pickCover(category: string, fabric: string): ArtVariant {
  const f = fabric.toLowerCase();
  if (/denim|jins/.test(f)) return "denim";
  if (/atlas|adras/.test(f)) return category === "Milliy libos" || category === "Ayollar ko‘ylagi" ? "ikatDress" : "ikat";
  if (/zig|linen/.test(f)) return "linen";
  if (/jun|kashemir/.test(f)) return "weave";
  const byCat: Record<string, ArtVariant> = {
    "Ayollar ko‘ylagi": "silk",
    "Ustki kiyim": "studio",
    "Erkaklar ko‘ylagi": "linen",
    "Bolalar kiyimi": "knit",
    Trikotaj: "knit",
    "Milliy libos": "ikatDress",
    "To‘y libosi": "silk",
    "Kapsula kolleksiya": "trio",
    "Print va naqsh": "ikat",
    Stilistika: "look",
  };
  return byCat[category] ?? "paper";
}

/* ---------------- defaults, sanitising, validation ---------------- */

export function emptyDraft(now: Date = new Date()): BriefDraft {
  return {
    title: "",
    category: "",
    season: nextSeason("SS", now),
    fabric: "",
    quantity: 0,
    sizes: ["S", "M", "L", "XL"],
    deadline: addDaysIso(now, 60),
    deliverables: [],
    budgetFrom: 0,
    budgetTo: 0,
    skills: [],
    styles: [],
    sampleBy: "partner",
    ipOwner: "buyurtmachi",
    cover: "paper",
  };
}

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");
const uniq = <T,>(xs: T[]) => Array.from(new Set(xs));

/** Lenient: coerces any partial input into a well-formed draft (invalid values dropped). */
export function sanitizeDraft(input: Partial<BriefDraft>, now: Date = new Date()): BriefDraft {
  const base = emptyDraft(now);
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
  const category = (CATEGORIES as readonly string[]).includes(String(input.category)) ? String(input.category) : "";
  const season = typeof input.season === "string" && /^(SS|AW)\d{2}$/.test(input.season) ? input.season : base.season;
  const deadline = typeof input.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.deadline) ? input.deadline : base.deadline;
  const budgetFrom = Math.max(0, Math.round(num(input.budgetFrom)));
  const budgetTo = Math.max(0, Math.round(num(input.budgetTo)));
  return {
    title: clean(input.title, 90),
    category,
    season,
    fabric: clean(input.fabric, 60),
    quantity: Math.max(0, Math.min(1_000_000, Math.round(num(input.quantity)))),
    sizes: uniq((input.sizes ?? []).map((s) => clean(s, 12)).filter(Boolean)).slice(0, 12),
    deadline,
    deliverables: uniq((input.deliverables ?? []).map((s) => clean(s, 48)).filter(Boolean)).slice(0, 10),
    budgetFrom: Math.min(budgetFrom, budgetTo || budgetFrom),
    budgetTo: Math.max(budgetTo, budgetFrom),
    skills: uniq((input.skills ?? []).filter((s): s is Skill => SKILL_KEYS.includes(s as Skill))),
    styles: uniq((input.styles ?? []).filter((s): s is Style => STYLE_KEYS.includes(s as Style))),
    sampleBy: input.sampleBy === "company" ? "company" : "partner",
    ipOwner: input.ipOwner === "dizayner" ? "dizayner" : "buyurtmachi",
    cover: COVER_OPTIONS.includes(input.cover as ArtVariant) ? (input.cover as ArtVariant) : pickCover(category, clean(input.fabric, 60)),
  };
}

/** Strict check before publishing. Returns an Uzbek message, or null when the draft is fine. */
export function validateDraft(d: BriefDraft, now: Date = new Date()): string | null {
  if (d.title.length < 4) return "Buyurtma nomini yozing (kamida 4 belgi).";
  if (!d.category) return "Kategoriyani tanlang.";
  if (!d.quantity || d.quantity < 1) return "Miqdorni kiriting.";
  if (d.deadline <= todayIso(now)) return "Muddat bugundan keyin bo‘lishi kerak.";
  if (!d.deliverables.length) return "Kamida bitta topshiriladigan ishni qo‘shing.";
  if (d.budgetFrom < 100_000 || d.budgetTo < d.budgetFrom) return "Byudjetni to‘g‘ri kiriting: «dan» «gacha»dan katta bo‘lmasin.";
  if (!d.skills.length) return "Kamida bitta ko‘nikmani tanlang, moslik shu bo‘yicha hisoblanadi.";
  return null;
}
