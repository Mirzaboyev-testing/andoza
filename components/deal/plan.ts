import type { Brief, Milestone, Skill, StageType } from "@/lib/types";

// Pure deal helpers shared by the actions (lib/actions/deals.ts) and the UI.
// The "Tanlash" modal computes the same split and checklist on the client.

export type PlanStep = {
  order: number;
  title: string;
  pct: number;
  /** Jarayon kartasi stage this milestone becomes after the contract is completed */
  stage: StageType;
  /** what the designer must deliver: ticked in the submit modal, listed on cards */
  checklist: readonly string[];
  /** expected file formats (shown, and checked by "Avtomatik tekshiruv") */
  formats: readonly string[];
};

/** Bosqichli to‘lov plan for technical (factory) work: 30% · 40% · 30%, each with a clear deliverable list. */
export const MILESTONE_PLAN: readonly PlanStep[] = [
  {
    order: 1,
    title: "Eskizlar",
    pct: 30,
    stage: "sketch",
    checklist: ["3 ta rangli eskiz", "Mato va rang palitrasi (Pantone/TPX)"],
    formats: ["JPG", "PNG", "PDF"],
  },
  {
    order: 2,
    title: "Tech pack + andoza",
    pct: 40,
    stage: "techpack",
    checklist: ["Old/orqa texnik chizma (flat)", "BOM: mato va furnitura", "POM: o‘lcham jadvali", "DXF andoza + grading S–XL"],
    formats: ["PDF", "DXF", "ZIP"],
  },
  {
    order: 3,
    title: "Namuna",
    pct: 30,
    stage: "sample",
    checklist: ["Tikilgan namuna fotosi yoki CLO 3D fitting", "O‘lchamlar POM bilan solishtirilgan"],
    formats: ["JPG", "PNG", "ZPRJ", "ZIP"],
  },
];

const TECH_SKILLS: readonly Skill[] = ["tech-pack", "andoza-dxf", "grading"];
const TECH_WORDS = /tech ?pack|dxf|andoza|grading|bom\b|pom\b/i;
const ANY_FORMAT = ["JPG", "PNG", "PDF", "ZIP", "DST", "ZPRJ"] as const;

/**
 * Plan built from a list of deliverables (packages, non-technical briefs such as a wedding
 * dress, styling or embroidery): first item → milestone 1, middle items → 2, last item → 3.
 */
export function planFromDeliverables(deliverables: readonly string[]): readonly PlanStep[] {
  const items = deliverables.map((d) => d.trim()).filter(Boolean);
  const first = items.slice(0, 1);
  const middle = items.slice(1, Math.max(2, items.length - 1));
  const last = items.length > 2 ? items.slice(-1) : [];
  return [
    { order: 1, title: "Eskiz va konsept", pct: 30, stage: "sketch", checklist: first.length ? first : ["Eskiz yoki konsept"], formats: ["JPG", "PNG", "PDF", "ZIP"] },
    { order: 2, title: "Asosiy ish", pct: 40, stage: "flat", checklist: middle.length ? middle : ["Kelishilgan asosiy ish"], formats: ANY_FORMAT },
    { order: 3, title: "Yakuniy topshiriq", pct: 30, stage: "sample", checklist: last.length ? last : ["Yakuniy fayllar, izohlar kiritilgan"], formats: ANY_FORMAT },
  ];
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
const sizeRank = (s: string) => (SIZE_ORDER.includes(s) ? SIZE_ORDER.indexOf(s) : 100 + (Number.parseFloat(s) || 0));

/** "S–XXL" / "92–116" from the order's sizes; null for individual fittings. */
function gradingRange(sizes: readonly string[]): string | null {
  const s = sizes.filter((x) => x !== "Individual").sort((a, b) => sizeRank(a) - sizeRank(b));
  if (!s.length) return null;
  return s.length > 1 ? `${s[0]}–${s[s.length - 1]}` : (s[0] ?? null);
}

/**
 * Technical briefs (tech pack, DXF, grading) keep the factory plan, with the grading range
 * taken from the order's sizes; everything else follows its own deliverables.
 */
export function planForBrief(brief: Pick<Brief, "skills" | "deliverables"> & Partial<Pick<Brief, "sizes">>): readonly PlanStep[] {
  const technical = brief.skills.some((s) => TECH_SKILLS.includes(s)) || brief.deliverables.some((d) => TECH_WORDS.test(d));
  if (!technical) return planFromDeliverables(brief.deliverables);
  const range = gradingRange(brief.sizes ?? []);
  if (!range) return MILESTONE_PLAN;
  return MILESTONE_PLAN.map((p) => ({ ...p, checklist: p.checklist.map((c) => c.replace("grading S–XL", `grading ${range}`)) }));
}

/** Plan step of a milestone: what was stored on it, or (old data) the factory plan matched by title, then order. */
export function planFor(m: Pick<Milestone, "order" | "title" | "pct"> & Partial<Pick<Milestone, "checklist" | "formats" | "stage">>): PlanStep | undefined {
  if (m.checklist?.length) {
    const base = MILESTONE_PLAN.find((p) => p.order === m.order);
    return { order: m.order, title: m.title, pct: m.pct, stage: m.stage ?? base?.stage ?? "sketch", checklist: m.checklist, formats: m.formats ?? base?.formats ?? ANY_FORMAT };
  }
  return MILESTONE_PLAN.find((p) => p.title === m.title) ?? MILESTONE_PLAN.find((p) => p.order === m.order);
}

/** "eskiz_v2.PNG" → "PNG" ("" when the name has no extension). */
export function fileExt(name?: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name ?? "");
  return m ? m[1]!.toUpperCase() : "";
}

/** Does the file extension match the milestone's expected formats? (JPEG counts as JPG) */
export function formatMatches(name: string | undefined, formats: readonly string[]): boolean {
  const ext = fileExt(name).replace(/^JPEG$/, "JPG");
  return Boolean(ext) && formats.includes(ext);
}

/**
 * Split a total into milestone amounts in whole so‘m.
 * The last milestone takes the rounding remainder, so the parts always sum to the total exactly.
 */
export function splitTotal(
  total: number,
  plan: readonly PlanStep[] = MILESTONE_PLAN,
): Array<{ order: number; title: string; pct: number; amount: number; checklist: string[]; formats: string[]; stage: StageType }> {
  const t = Math.round(total);
  let used = 0;
  return plan.map((m, i) => {
    const amount = i === plan.length - 1 ? t - used : Math.round((t * m.pct) / 100);
    used += amount;
    return { order: m.order, title: m.title, pct: m.pct, amount, checklist: [...m.checklist], formats: [...m.formats], stage: m.stage };
  });
}

/** Sums used on the escrow ledger. held = still on the platform (held + submitted). */
export function ledger(milestones: Milestone[]) {
  const paid = milestones.filter((m) => m.status === "paid").reduce((s, m) => s + m.amount, 0);
  const held = milestones.filter((m) => m.status !== "paid").reduce((s, m) => s + m.amount, 0);
  const paidPct = milestones.filter((m) => m.status === "paid").reduce((s, m) => s + m.pct, 0);
  return { paid, held, paidPct };
}

/** A held milestone that already has a submission was returned by the company with a note (changeNote). */
export function isReturned(m: Milestone): boolean {
  return m.status === "held" && Boolean(m.changeNote || m.submittedAt);
}

/** Uploaded files are data: URLs in the static build ("" / undefined when too large to keep). */
export function previewable(m: Pick<Milestone, "fileUrl" | "fileName">, isImageName: boolean): boolean {
  return Boolean(m.fileUrl) && (isImageName || Boolean(m.fileUrl?.startsWith("data:image/")));
}

/** The milestone the designer may deliver now: the first unpaid one, only if every earlier one is paid. */
export function currentMilestone(milestones: Milestone[]): Milestone | undefined {
  const sorted = [...milestones].sort((a, b) => a.order - b.order);
  return sorted.find((m) => m.status !== "paid");
}

/** Drop the "(demo)" marker in running text (notifications, sentences). */
export function plainName(name: string): string {
  return name.replace(/\s*\(demo\)\s*$/, "");
}

export const MILESTONE_STATUS_LABEL = {
  held: "Kutilmoqda",
  submitted: "Tekshiruvda",
  paid: "To‘landi",
  returned: "Qaytarildi",
} as const;
