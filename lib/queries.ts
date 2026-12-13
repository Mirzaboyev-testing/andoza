import { readDB } from "./db";
import type {
  Brief,
  CompanyProfile,
  Contract,
  DB,
  DesignerProfile,
  ExperienceItem,
  Milestone,
  Project,
  Review,
  Stage,
  User,
} from "./types";
import { STAGE_ORDER } from "./labels";
import { isImage } from "./format";
import { isAboutCompany, isAboutDesigner } from "./rules";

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
  const rs = db.reviews.filter((r) => r.designerId === designerId && isAboutDesigner(r));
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
    .filter((r) => r.designerId === designerId && isAboutDesigner(r))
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

/** Reviews designers wrote about a customer, newest first. */
export function reviewsOfCompany(companyId: string, db: DB = readDB()): Review[] {
  return db.reviews
    .filter((r) => r.companyId === companyId && isAboutCompany(r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface CompanyTrust {
  briefs: number;
  contracts: number;
  completed: number;
  /** total money this customer has put into escrow */
  escrowTotal: number;
  paidMilestones: number;
  /** average hours from submission to the customer's decision on paid milestones (null = no history) */
  avgReviewHours: number | null;
  /** milestones paid only because the customer missed the review window */
  autoReleased: number;
  returns: number;
  /** % of paid milestones the customer approved themselves (null = no history) */
  payOnTimePct: number | null;
  rating: number;
  ratingCount: number;
}

/** Payment discipline of a customer, computed from real contract history. */
export function companyTrust(companyId: string, db: DB = readDB()): CompanyTrust {
  const contracts = db.contracts.filter((c) => c.companyId === companyId);
  const ids = new Set(contracts.map((c) => c.id));
  const ms = db.milestones.filter((m) => ids.has(m.contractId));
  const paid = ms.filter((m) => m.status === "paid");
  const timed = paid.filter((m) => m.submittedAt && m.paidAt && !m.autoReleased);
  const avgReviewHours = timed.length
    ? Math.round(timed.reduce((s, m) => s + (new Date(m.paidAt!).getTime() - new Date(m.submittedAt!).getTime()) / 3_600_000, 0) / timed.length)
    : null;
  const autoReleased = paid.filter((m) => m.autoReleased).length;
  const rs = reviewsOfCompany(companyId, db);
  return {
    briefs: db.briefs.filter((b) => b.companyId === companyId).length,
    contracts: contracts.length,
    completed: contracts.filter((c) => c.status === "completed").length,
    escrowTotal: contracts.reduce((s, c) => s + c.total, 0),
    paidMilestones: paid.length,
    avgReviewHours,
    autoReleased,
    returns: ms.filter((m) => m.returnedAt).length,
    payOnTimePct: paid.length ? Math.round(((paid.length - autoReleased) / paid.length) * 100) : null,
    rating: rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : 0,
    ratingCount: rs.length,
  };
}

/** Customer user whose display name matches a project's client text (for linking). */
export function companyByName(name: string | undefined, db: DB = readDB()): User | undefined {
  if (!name) return undefined;
  const clean = name.replace(/\s*\(demo\)\s*$/, "").trim().toLowerCase();
  return db.users.find((u) => u.role === "company" && u.name.replace(/\s*\(demo\)\s*$/, "").trim().toLowerCase() === clean);
}

export interface WorkedWith {
  user: User;
  profile?: CompanyProfile;
  contracts: number;
  completed: number;
  /** the customer's rating of this designer, if they left one */
  rating?: number;
}

/** Customers a designer has worked with: contracts, reviews and client-verified projects. */
export function customersOf(designerId: string, db: DB = readDB()): WorkedWith[] {
  const map = new Map<string, WorkedWith>();
  const add = (companyId: string) => {
    let w = map.get(companyId);
    if (!w) {
      const c = getCompany(companyId, db);
      if (!c) return undefined;
      w = { user: c.user, profile: c.profile, contracts: 0, completed: 0 };
      map.set(companyId, w);
    }
    return w;
  };
  for (const c of db.contracts.filter((x) => x.designerId === designerId)) {
    const w = add(c.companyId);
    if (w) {
      w.contracts++;
      if (c.status === "completed") w.completed++;
    }
  }
  for (const r of reviewsOf(designerId, db)) {
    const w = add(r.companyId);
    if (w) {
      w.rating = r.rating;
      if (!db.contracts.some((c) => c.id === r.contractId)) w.completed++;
    }
  }
  for (const p of projectsOf(designerId, db)) {
    const u = companyByName(p.client, db);
    if (u) add(u.id);
  }
  return [...map.values()].sort((a, b) => b.completed + b.contracts - (a.completed + a.contracts));
}

/** Designers a customer saved to their shortlist, newest first. */
export function savedDesigners(userId: string, db: DB = readDB()): DesignerView[] {
  return (db.saved ?? [])
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((s) => getDesigner(s.designerId, db))
    .filter((d): d is DesignerView => Boolean(d));
}

/** How many customers keep this designer on their shortlist. */
export function savesOf(designerId: string, db: DB = readDB()): number {
  return (db.saved ?? []).filter((s) => s.designerId === designerId).length;
}

/* ---------------- Ishlar: process cards as a public feed ---------------- */

export interface WorkItem {
  project: Project;
  designer: DesignerView;
  /** stages in canonical order */
  stages: Stage[];
  /** sealed stages, 0–7 */
  done: number;
  /** all 7 stages sealed */
  full: boolean;
  /** customer who accepted a stage (verified by client) */
  approvedBy?: string;
  /** newest uploaded image, shown instead of the generated cover */
  image?: string;
}

function toWork(project: Project, designer: DesignerView, db: DB): WorkItem {
  const stages = stagesOf(project.id, db);
  const img = [...stages].reverse().find((s) => s.fileUrl && isImage(s.fileType, s.fileName));
  return {
    project,
    designer,
    stages,
    done: stages.length,
    full: stages.length === STAGE_ORDER.length,
    approvedBy: stages.find((s) => s.approvedBy)?.approvedBy,
    image: img?.fileUrl,
  };
}

/** Every designer's process cards, newest first. */
export function listWorks(db: DB = readDB()): WorkItem[] {
  const designers = new Map(listDesigners(db).map((d) => [d.user.id, d]));
  return db.projects
    .flatMap((p) => {
      const d = designers.get(p.designerId);
      return d ? [toWork(p, d, db)] : [];
    })
    .sort((a, b) => b.project.createdAt.localeCompare(a.project.createdAt));
}

/** One designer's process cards, newest first. */
export function worksOf(designerId: string, db: DB = readDB()): WorkItem[] {
  const d = getDesigner(designerId, db);
  return d ? projectsOf(designerId, db).map((p) => toWork(p, d, db)) : [];
}

/** Best works first: accepted by a customer, then complete, then newest. */
export function topWorks(works: WorkItem[], n = 3): WorkItem[] {
  return [...works]
    .sort(
      (a, b) =>
        Number(Boolean(b.approvedBy)) - Number(Boolean(a.approvedBy)) ||
        b.done - a.done ||
        b.project.createdAt.localeCompare(a.project.createdAt),
    )
    .slice(0, n);
}

/* ---------------- Tajriba (LinkedIn-style timeline) ---------------- */

/** Work and study without an end date are ongoing; certificates and contests are one-off. */
export function isOngoing(x: ExperienceItem): boolean {
  return !x.to && (x.kind === "ish" || x.kind === "talim");
}

/** Experience, most recent first (ongoing items on top). */
export function experienceOf(profile: DesignerProfile): ExperienceItem[] {
  const end = (x: ExperienceItem) => (isOngoing(x) ? "9999" : (x.to ?? x.from));
  return [...(profile.experience ?? [])].sort((a, b) => end(b).localeCompare(end(a)) || b.from.localeCompare(a.from));
}
