import { readDB } from "./db";
import type {
  ArtVariant,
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
import { artPhoto } from "./photos";
import { isAboutCompany, isAboutDesigner } from "./rules";

// Shared read helpers. Modules may add their own helpers in their own files;
// prefer reusing these. All functions read a fresh snapshot of the DB unless
// you pass one in (pass `db` when calling several helpers in one render).

export type DesignerView = {
  user: User;
  profile: DesignerProfile;
  rating: number;
  reviewCount: number;
  projectCount: number;
  /** cover mosaic (catalog card, profile banner): own works first, then drawings. See coverTiles(). */
  tiles: CoverTile[];
};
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
  const own = db.projects.filter((p) => p.designerId === userId);
  return { user, profile, rating, reviewCount: count, projectCount: own.length, tiles: coverTiles(bestFirst(own, db), profile.covers, 5, db) };
}

/* ---------------- Cover mosaic ---------------- */

/** One tile of a designer's cover mosaic (catalog card, profile banner, dashboard hero). */
export interface CoverTile {
  variant: ArtVariant;
  /** the designer's own project on this tile; missing = a plain drawing of `variant` */
  project?: Project;
  /** newest uploaded stage image of that project */
  image?: string;
}

/**
 * Tiles from the designer's OWN works first (in the order given), then drawings of
 * the profile's cover variants. Never another designer's photo: render a tile
 * without a project with `photo={false}`.
 */
export function coverTiles(projects: Project[], covers: ArtVariant[], n: number, db: DB = readDB()): CoverTile[] {
  const out: CoverTile[] = projects.slice(0, n).map((p) => ({ variant: p.cover, project: p, image: latestImage(p.id, db) }));
  const used = new Set(out.map((t) => t.variant));
  const fresh = covers.filter((v) => !used.has(v));
  const fill: ArtVariant[] = fresh.length ? fresh : covers.length ? covers : ["paper"];
  for (let i = 0; out.length < n; i++) out.push({ variant: fill[i % fill.length]! });
  return out;
}

/** Best works first: with a picture (photo or upload), accepted by a customer, more sealed stages, newest. */
function bestFirst(projects: Project[], db: DB): Project[] {
  const ids = new Set(projects.map((p) => p.id));
  const stats = new Map<string, { done: number; approved: boolean; upload: boolean }>();
  for (const s of db.stages) {
    if (!ids.has(s.projectId)) continue;
    const x = stats.get(s.projectId) ?? { done: 0, approved: false, upload: false };
    x.done++;
    if (s.approvedBy) x.approved = true;
    if (s.fileUrl && isImage(s.fileType, s.fileName)) x.upload = true;
    stats.set(s.projectId, x);
  }
  const st = (p: Project) => stats.get(p.id) ?? { done: 0, approved: false, upload: false };
  const pictured = (p: Project) => st(p).upload || Boolean(p.photo ?? artPhoto(p.cover, p.id));
  return [...projects].sort(
    (a, b) =>
      Number(pictured(b)) - Number(pictured(a)) ||
      Number(st(b).approved) - Number(st(a).approved) ||
      st(b).done - st(a).done ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

/** Newest uploaded image among a project's stages (canonical order, last first). */
function latestImage(projectId: string, db: DB): string | undefined {
  return [...stagesOf(projectId, db)].reverse().find((s) => s.fileUrl && isImage(s.fileType, s.fileName))?.fileUrl;
}

/* ---------------- Orders (career level) ---------------- */

export interface OrderCount {
  /** completed ANDOZA contracts and reviewed jobs */
  platform: number;
  /** orders done before joining ANDOZA (DesignerProfile.pastOrders) */
  past: number;
  total: number;
}

/** Accepted orders that count toward the level (LEVEL_RULE): platform history plus pastOrders. */
export function ordersOf(designerId: string, db: DB = readDB()): OrderCount {
  const ids = new Set(db.contracts.filter((c) => c.designerId === designerId && c.status === "completed").map((c) => c.id));
  for (const r of db.reviews) if (r.designerId === designerId && isAboutDesigner(r)) ids.add(r.contractId);
  const past = Math.max(0, Math.floor(db.designers.find((p) => p.userId === designerId)?.pastOrders ?? 0));
  return { platform: ids.size, past, total: ids.size + past };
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

/** Customer who accepted a stage of this project (client-verified). A client name typed on the card alone does not count. */
export function verifiedClient(project: Project, db: DB = readDB()): User | undefined {
  const s = db.stages.find((x) => x.projectId === project.id && x.approvedBy);
  return s ? companyByName(s.approvedBy, db) : undefined;
}

export interface WorkedWith {
  user: User;
  profile?: CompanyProfile;
  contracts: number;
  completed: number;
  /** reviewed jobs that have no contract on the platform (history before the escrow flow) */
  past: number;
  /** the customer's rating of this designer, if they left one */
  rating?: number;
}

/** Customers a designer has worked with: contracts, reviews and client-verified projects (a stage accepted by them). */
export function customersOf(designerId: string, db: DB = readDB()): WorkedWith[] {
  const map = new Map<string, WorkedWith>();
  const add = (companyId: string) => {
    let w = map.get(companyId);
    if (!w) {
      const c = getCompany(companyId, db);
      if (!c) return undefined;
      w = { user: c.user, profile: c.profile, contracts: 0, completed: 0, past: 0 };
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
      if (!db.contracts.some((c) => c.id === r.contractId)) {
        w.completed++;
        w.past++;
      }
    }
  }
  // Projects count only when the customer accepted a stage, not because a name was typed in.
  for (const p of projectsOf(designerId, db)) {
    const u = verifiedClient(p, db);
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
  return {
    project,
    designer,
    stages,
    done: stages.length,
    full: stages.length === STAGE_ORDER.length,
    approvedBy: stages.find((s) => s.approvedBy)?.approvedBy,
    image: latestImage(project.id, db),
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
