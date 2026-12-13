import "server-only";
import { readDB } from "./db";
import type {
  Brief,
  CompanyProfile,
  Contract,
  DB,
  DesignerProfile,
  Milestone,
  Project,
  Review,
  Stage,
  User,
} from "./types";
import { STAGE_ORDER } from "./labels";

// Shared read helpers. Modules may add their own helpers in their own files;
// prefer reusing these. All functions read a fresh snapshot of the DB unless
// you pass one in (pass `db` when calling several helpers in one render).

export type DesignerView = { user: User; profile: DesignerProfile; rating: number; reviewCount: number; projectCount: number };
export type CompanyView = { user: User; profile: CompanyProfile };

export function getUser(id: string, db: DB = readDB()): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function getUserBySlug(slug: string, db: DB = readDB()): User | undefined {
  return db.users.find((u) => u.slug === slug);
}

export function ratingFor(designerId: string, db: DB = readDB()): { rating: number; count: number } {
  const rs = db.reviews.filter((r) => r.designerId === designerId);
  if (!rs.length) return { rating: 0, count: 0 };
  const avg = rs.reduce((s, r) => s + r.rating, 0) / rs.length;
  return { rating: Math.round(avg * 10) / 10, count: rs.length };
}

export function getDesigner(userId: string, db: DB = readDB()): DesignerView | undefined {
  const user = db.users.find((u) => u.id === userId && u.role === "designer");
  const profile = db.designers.find((p) => p.userId === userId);
  if (!user || !profile) return undefined;
  const { rating, count } = ratingFor(userId, db);
  return { user, profile, rating, reviewCount: count, projectCount: db.projects.filter((p) => p.designerId === userId).length };
}

export function listDesigners(db: DB = readDB()): DesignerView[] {
  return db.designers.map((p) => getDesigner(p.userId, db)).filter((x): x is DesignerView => Boolean(x));
}

export function getCompany(userId: string, db: DB = readDB()): CompanyView | undefined {
  const user = db.users.find((u) => u.id === userId && u.role === "company");
  const profile = db.companies.find((c) => c.userId === userId);
  if (!user || !profile) return undefined;
  return { user, profile };
}

export function projectsOf(designerId: string, db: DB = readDB()): Project[] {
  return db.projects
    .filter((p) => p.designerId === designerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Stages of a project in canonical order (moodboard → lookbook). */
export function stagesOf(projectId: string, db: DB = readDB()): Stage[] {
  return db.stages
    .filter((s) => s.projectId === projectId)
    .sort((a, b) => STAGE_ORDER.indexOf(a.type) - STAGE_ORDER.indexOf(b.type));
}

export function reviewsOf(designerId: string, db: DB = readDB()): Review[] {
  return db.reviews
    .filter((r) => r.designerId === designerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function openBriefs(db: DB = readDB()): Brief[] {
  return db.briefs.filter((b) => b.status === "open").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function briefsOfCompany(companyId: string, db: DB = readDB()): Brief[] {
  return db.briefs.filter((b) => b.companyId === companyId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function contractsOf(userId: string, db: DB = readDB()): Contract[] {
  return db.contracts
    .filter((c) => c.designerId === userId || c.companyId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function milestonesOf(contractId: string, db: DB = readDB()): Milestone[] {
  return db.milestones.filter((m) => m.contractId === contractId).sort((a, b) => a.order - b.order);
}

export function unreadCount(userId: string, db: DB = readDB()): number {
  return db.notifications.filter((n) => n.userId === userId && !n.read).length;
}

/** Profile strength 0–100 used on the designer dashboard. */
export function profileStrength(d: DesignerView, db: DB = readDB()): { pct: number; hint: string } {
  const projects = projectsOf(d.user.id, db);
  const fullCards = projects.filter((p) => stagesOf(p.id, db).length === STAGE_ORDER.length).length;
  let pct = 30;
  if (d.user.bio) pct += 10;
  if (d.profile.verifiedSkills.length >= 2) pct += 20;
  if (projects.length >= 1) pct += 10;
  if (fullCards >= 1) pct += 15;
  if (fullCards >= 3) pct += 10;
  if (d.reviewCount >= 1) pct += 5;
  pct = Math.min(100, pct);
  const hint =
    fullCards < 3
      ? "Yana bitta to‘liq jarayon kartasi qo‘shing"
      : d.profile.verifiedSkills.length < 3
        ? "Mahorat sinovidan o‘ting"
        : "Profil kuchli, buyurtmalarni kuting";
  return { pct, hint };
}
