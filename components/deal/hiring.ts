import type { ApplicantStage, Brief, DB, Project, Proposal, Skill } from "@/lib/types";
import type { DesignerView } from "@/lib/queries";
import type { MatchResult } from "@/lib/match";
import { isAboutDesigner } from "@/lib/rules";
import { daysLeft, somShort } from "@/lib/format";

// Pure helpers for the customer's hiring pipeline on /briefs/view (no hooks, no network).

export type RankedProposal = { proposal: Proposal; designer: DesignerView; match: MatchResult };

/** An applicant with the extra facts the compare view needs. */
export type Applicant = RankedProposal & {
  /** newest portfolio projects (covers for thumbnails) */
  projects: Project[];
  /** contracts finished with customers (platform contracts + reviewed past work) */
  finished: number;
};

/** Pipeline filter: a stage, the rejected pile, or everything. */
export type PipelineTab = "hammasi" | ApplicantStage | "rad";

export const stageOf = (p: Proposal): ApplicantStage => p.stage ?? "yangi";

export function tabOf(p: Proposal): PipelineTab | null {
  if (p.status === "rejected") return "rad";
  if (p.status === "accepted") return null; // shown only under "Hammasi"
  return stageOf(p);
}

export function budgetNote(price: number, brief: Brief): { text: string; cls: string; inside: boolean } {
  if (price > brief.budgetTo) return { text: `byudjetdan ${somShort(price - brief.budgetTo)} yuqori`, cls: "text-warn", inside: false };
  if (price < brief.budgetFrom) return { text: "byudjetdan past", cls: "text-muted", inside: true };
  return { text: "✓ byudjet ichida", cls: "text-ok", inside: true };
}

export function deadlineNote(days: number, brief: Brief, now: Date = new Date()): { text: string; cls: string; fits: boolean } {
  const left = daysLeft(brief.deadline, now);
  if (left <= 0) return { text: "buyurtma muddati o‘tgan", cls: "text-warn", fits: false };
  if (days <= left) return { text: `✓ muddatga sig‘adi · ${left - days} kun zaxira`, cls: "text-ok", fits: true };
  return { text: `muddatdan ${days - left} kun oshadi`, cls: "text-warn", fits: false };
}

export type SkillCheck = { skill: Skill; state: "verified" | "listed" | "missing" };

export function skillChecks(brief: Brief, d: DesignerView): SkillCheck[] {
  return brief.skills.map((skill) => ({
    skill,
    state: d.profile.verifiedSkills.includes(skill) ? "verified" : d.profile.skills.includes(skill) ? "listed" : "missing",
  }));
}

/** Finished work: completed platform contracts plus reviewed past contracts (seed history). */
export function finishedCount(designerId: string, db: DB): number {
  const done = new Set(db.contracts.filter((c) => c.designerId === designerId && c.status === "completed").map((c) => c.id));
  for (const r of db.reviews) if (r.designerId === designerId && isAboutDesigner(r)) done.add(r.contractId);
  return done.size;
}

/* ---------------- "AI tavsiyasi": transparent, deterministic pick ---------------- */

export const PICK_WEIGHTS = { match: 50, price: 30, rating: 20 } as const;
export const PICK_FORMULA = `${PICK_WEIGHTS.match}% moslik · ${PICK_WEIGHTS.price}% narx byudjetda · ${PICK_WEIGHTS.rating}% reyting`;

/** 0–1: inside or below the budget = 1; every 10% over the top of the budget costs 0.4. */
function priceFit(price: number, brief: Brief): number {
  if (price <= brief.budgetTo) return 1;
  return Math.max(0, 1 - ((price - brief.budgetTo) / brief.budgetTo) * 4);
}

/** 0–1: average stars; a designer without reviews gets a neutral 0.6. */
function ratingFit(d: DesignerView): number {
  return d.reviewCount ? d.rating / 5 : 0.6;
}

export function pickScore(a: RankedProposal, brief: Brief): number {
  const s = (a.match.score / 100) * PICK_WEIGHTS.match + priceFit(a.proposal.price, brief) * PICK_WEIGHTS.price + ratingFit(a.designer) * PICK_WEIGHTS.rating;
  return Math.round(s);
}

const comma = (n: number) => n.toString().replace(".", ",");

/** Best pending applicant and a one-sentence reason. Undefined when nobody is pending. */
export function recommendApplicant(items: RankedProposal[], brief: Brief): { proposalId: string; name: string; score: number; text: string } | undefined {
  const ranked = items
    .filter((x) => x.proposal.status === "pending")
    .map((x) => ({ x, score: pickScore(x, brief) }))
    .sort((a, b) => b.score - a.score || b.x.match.score - a.x.match.score || a.x.proposal.price - b.x.proposal.price);
  const best = ranked[0];
  if (!best) return undefined;
  const { proposal: p, designer: d, match: m } = best.x;
  const budget = budgetNote(p.price, brief);
  const price =
    p.price < brief.budgetFrom ? `narx ${somShort(p.price)}, byudjetdan past` : budget.inside ? `narx ${somShort(p.price)} va byudjet ichida` : `narx ${budget.text}`;
  const rating = d.reviewCount ? `reyting ★ ${comma(d.rating)} (${d.reviewCount} sharh)` : "sharhlar hali yo‘q";
  const next = ranked[1];
  const nextName = next?.x.designer.user.name.split(" ")[0] ?? "";
  const diff = next ? best.score - next.score : 0;
  const margin = !next ? "" : diff > 0 ? `, keyingi nomzod ${nextName}dan ${diff} ball yuqori` : `, ${nextName} bilan teng, moslik yoki narx hal qildi`;
  return {
    proposalId: p.id,
    name: d.user.name,
    score: best.score,
    text: `Moslik ${m.score}%, ${price}, ${rating}: umumiy ball ${best.score}/100${margin}.`,
  };
}
