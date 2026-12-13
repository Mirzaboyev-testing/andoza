import type { Milestone, StageType } from "@/lib/types";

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

/** Bosqichli to‘lov plan: 30% · 40% · 30%, each with a clear deliverable list. */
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
    formats: ["PDF", "DXF"],
  },
  {
    order: 3,
    title: "Namuna",
    pct: 30,
    stage: "sample",
    checklist: ["Tikilgan namuna fotosi yoki CLO 3D fitting", "O‘lchamlar POM bilan solishtirilgan"],
    formats: ["JPG", "ZPRJ"],
  },
];

/** Plan step of a milestone (matched by title, then by order). */
export function planFor(m: Pick<Milestone, "order" | "title">): PlanStep | undefined {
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
export function splitTotal(total: number): Array<{ order: number; title: string; pct: number; amount: number }> {
  const t = Math.round(total);
  let used = 0;
  return MILESTONE_PLAN.map((m, i) => {
    const amount = i === MILESTONE_PLAN.length - 1 ? t - used : Math.round((t * m.pct) / 100);
    used += amount;
    return { order: m.order, title: m.title, pct: m.pct, amount };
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
