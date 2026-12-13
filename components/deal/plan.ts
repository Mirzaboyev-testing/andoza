import type { Milestone } from "@/lib/types";

// Pure deal helpers shared by the server actions (lib/actions/deals.ts) and the UI.
// No server-only imports here: the "Tanlash" modal computes the same split on the client.

/** Bosqichli to‘lov plan: 30% · 40% · 30%. */
export const MILESTONE_PLAN = [
  { order: 1, title: "Eskizlar", pct: 30 },
  { order: 2, title: "Tech pack + andoza", pct: 40 },
  { order: 3, title: "Namuna", pct: 30 },
] as const;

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
