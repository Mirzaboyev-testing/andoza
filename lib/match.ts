import type { Brief, DB, DesignerProfile } from "./types";
import { SKILL_LABEL, STYLE_LABEL } from "./labels";
import { isAboutDesigner } from "./rules";

// Moslik formulasi (from the ANDOZA guide):
//   40% ko‘nikma · 25% uslub · 20% reyting · 15% tajriba  →  0–100
// Pure function: safe on server and client. AI may add a one-line explanation
// on top, but the score itself is deterministic and explainable.

export interface MatchResult {
  score: number;
  parts: { skill: number; style: number; rating: number; experience: number };
  reasons: string[];
}

export function matchScore(brief: Brief, designer: DesignerProfile, db: DB): MatchResult {
  // skills (0–1): verified skill = full credit, listed but unverified = half
  const need = brief.skills.length ? brief.skills : [];
  let skillPts = 0;
  for (const s of need) {
    if (designer.verifiedSkills.includes(s)) skillPts += 1;
    else if (designer.skills.includes(s)) skillPts += 0.5;
  }
  const skill = need.length ? skillPts / need.length : 0.5;

  // style (0–1): share of the designer's DNA that matches the brief's styles
  const stylePct = brief.styles.length
    ? designer.styleDna.filter((x) => brief.styles.includes(x.style)).reduce((s, x) => s + x.pct, 0)
    : 60;
  const style = Math.min(1, stylePct / 60);

  // trust (0–1): reviews × on-time delivery. A designer without reviews earns
  // base trust from proof instead — full 7/7 process cards and verified badges —
  // so juniors can compete (capped below an established designer).
  const rs = db.reviews.filter((r) => r.designerId === designer.userId && isAboutDesigner(r));
  const fullCards = db.projects.filter(
    (p) => p.designerId === designer.userId && db.stages.filter((s) => s.projectId === p.id).length >= 7,
  ).length;
  const rating = rs.length
    ? ((rs.reduce((s, r) => s + r.rating, 0) / rs.length) / 5) * 0.7 + (designer.onTime / 100) * 0.3
    : Math.min(0.7, 0.3 + 0.15 * Math.min(fullCards, 2) + 0.1 * Math.min(designer.verifiedSkills.length, 2));

  // experience (0–1): finished projects in the same category
  const same = db.projects.filter((p) => p.designerId === designer.userId && p.category === brief.category).length;
  const experience = Math.min(1, same / 3 + (designer.level === "senior" || designer.level === "art-direktor" ? 0.3 : 0));

  const score = Math.round(skill * 40 + style * 25 + rating * 20 + experience * 15);

  const reasons: string[] = [];
  const verified = need.filter((s) => designer.verifiedSkills.includes(s));
  if (verified.length) reasons.push(`${verified.map((s) => SKILL_LABEL[s]).join(", ")} tasdiqlangan`);
  const missing = need.filter((s) => !designer.skills.includes(s));
  const top = designer.styleDna.find((x) => brief.styles.includes(x.style));
  if (top) reasons.push(`Uslub mos: ${STYLE_LABEL[top.style].toLowerCase()} ${top.pct}%`);
  if (same) reasons.push(`«${brief.category}» bo‘yicha ${same} ta loyiha`);
  if (rs.length) reasons.push(`Muddatga ${designer.onTime}% rioya`);
  else reasons.push(fullCards ? `Sharh hali yo‘q, ${fullCards} ta to‘liq jarayon kartasi bor` : "Yangi dizayner: ishonch sinov va kartalardan hisoblanadi");
  if (missing.length) reasons.push(`Yetishmaydi: ${missing.map((s) => SKILL_LABEL[s]).join(", ")}`);

  return {
    score: Math.max(0, Math.min(100, score)),
    parts: { skill: Math.round(skill * 40), style: Math.round(style * 25), rating: Math.round(rating * 20), experience: Math.round(experience * 15) },
    reasons,
  };
}

/** Rank all designers for a brief, best first. */
export function rankDesigners(brief: Brief, db: DB): Array<{ designerId: string; match: MatchResult }> {
  return db.designers
    .map((d) => ({ designerId: d.userId, match: matchScore(brief, d, db) }))
    .sort((a, b) => b.match.score - a.match.score);
}
