// ANDOZA MVP — shared domain types. This file is the contract between modules.
// Owned by the foundation. Modules add their own local types in their own files.

export type Role = "designer" | "company";
export type Level = "talaba" | "junior" | "middle" | "senior" | "art-direktor";
export type Specialty =
  | "fashion"
  | "konstruktor"
  | "texnik"
  | "print"
  | "3d"
  | "stilist"
  | "kashta"
  | "trikotaj";
export type Skill =
  | "tech-pack"
  | "andoza-dxf"
  | "clo-3d"
  | "grading"
  | "illustrator"
  | "eskiz"
  | "print-dizayn"
  | "trikotaj"
  | "kashta"
  | "stilistika"
  | "gerber"
  // CAD / software used by Uzbek factories and studios
  | "grafis"
  | "gemini-cad"
  | "lectra"
  | "assyst"
  | "marvelous"
  | "browzwear"
  | "coreldraw"
  | "wilcom";
export type Style =
  | "minimalizm"
  | "milliy"
  | "streetwear"
  | "klassika"
  | "avangard"
  | "romantik"
  | "sport";

/** Generated "photograph" visuals (CSS fabrics + SVG silhouettes). See components/art. */
export type ArtVariant =
  | "studio"
  | "ikat"
  | "ikatDress"
  | "pleat"
  | "weave"
  | "paper"
  | "silk"
  | "knit"
  | "look"
  | "linen"
  | "denim"
  | "trio";

/** The 7 stages of a Process Card (Jarayon kartasi), in order. */
export type StageType =
  | "moodboard"
  | "sketch"
  | "flat"
  | "techpack"
  | "pattern"
  | "sample"
  | "lookbook";

export interface User {
  id: string;
  role: Role;
  name: string;
  slug: string;
  city: string;
  /** 0–360, used to tint the avatar gradient */
  hue: number;
  email?: string;
  bio?: string;
  createdAt: string;
}

export interface StyleShare {
  style: Style;
  pct: number;
}

export interface DesignerProfile {
  userId: string;
  title: string; // e.g. "Texnik dizayner · Konstruktor-modelyer"
  specialties: Specialty[];
  skills: Skill[];
  /** Badges in the Skill Passport. Only granted by accepted work, a challenge or a checked certificate. */
  verifiedSkills: Skill[];
  styleDna: StyleShare[];
  level: Level;
  /** typical project price range, so‘m */
  rateFrom: number;
  rateTo: number;
  available: boolean;
  views: number;
  /** % of milestones delivered on time */
  onTime: number;
  /** 26 weeks × 7 days of activity levels 0–4 ("Tikuv izi") */
  activity: number[];
  covers: ArtVariant[];
  /** Fixed-price service packages shown on the profile (1-click order). */
  packages?: ServicePackage[];
  /** LinkedIn-style timeline: work, education, certificates, contests. */
  experience?: ExperienceItem[];
  /** spoken languages, e.g. ["O‘zbek", "Rus", "Ingliz"] */
  languages?: string[];
  /** accepted orders done before joining ANDOZA (off-platform history); counted toward the level */
  pastOrders?: number;
}

export type ExperienceKind = "ish" | "talim" | "sertifikat" | "tanlov";

export interface ExperienceItem {
  id: string;
  kind: ExperienceKind;
  /** role or degree, e.g. "Bosh konstruktor" */
  title: string;
  /** company, school or organiser */
  org: string;
  /** year or "YYYY-MM" */
  from: string;
  /** missing = hozirgacha */
  to?: string;
  note?: string;
}

export interface ServicePackage {
  id: string;
  tier: "asosiy" | "standart" | "pro";
  title: string;
  price: number; // so‘m
  days: number;
  deliverables: string[];
}

export type CompanyKind = "fabrika" | "brend" | "dokon" | "shaxsiy" | "teatr";

export interface CompanyProfile {
  userId: string;
  kind: CompanyKind;
  about: string;
  /** demo wallet, so‘m. Funding a contract moves money from here into escrow. */
  balance: number;
}

export interface Project {
  id: string;
  designerId: string;
  title: string;
  season: string; // "AW26", "SS27"
  category: string; // "Ayollar ko‘ylagi", "Ustki kiyim"...
  fabric?: string;
  client?: string;
  summary?: string;
  cover: ArtVariant;
  /** exact cover photo (public/images/photos/<name>.jpg); missing = picked from the cover pool */
  photo?: string;
  createdAt: string;
}

export interface Stage {
  id: string;
  projectId: string;
  type: StageType;
  note?: string;
  /** uploaded file served from /api/files/<name> */
  fileUrl?: string;
  fileName?: string;
  fileType?: string;
  /** visual used when there is no uploaded image */
  art?: ArtVariant;
  /** Authorship seal (Mualliflik muhri): SHA-256 of the file (or of seed content) */
  sha256: string;
  createdAt: string;
  approvedBy?: string; // company name that accepted it
  /** seeded thumbnail photo(s) from public/images/photos: 1 for a stage, up to 4 for a moodboard; missing = drawing */
  photos?: string[];
}

export type BriefStatus = "open" | "in_progress" | "closed";

export type IpOwner = "buyurtmachi" | "dizayner";

export interface Brief {
  id: string;
  companyId: string;
  title: string;
  rawText?: string; // what the company typed before AI structured it
  category: string;
  season: string;
  fabric: string;
  quantity: number;
  sizes: string[];
  deadline: string; // ISO date
  deliverables: string[];
  budgetFrom: number;
  budgetTo: number;
  skills: Skill[];
  styles: Style[];
  sampleBy: "company" | "partner";
  /** Who owns the design after full payment. Missing = "buyurtmachi". */
  ipOwner?: IpOwner;
  status: BriefStatus;
  cover: ArtVariant;
  aiFilled: boolean;
  createdAt: string;
}

export type ProposalStatus = "pending" | "accepted" | "rejected";

/**
 * Where a pending application sits in the customer's hiring pipeline.
 * yangi → ko‘rildi → saralangan → intervyu, then status accepted / rejected.
 */
export type ApplicantStage = "yangi" | "korildi" | "saralangan" | "intervyu";

export interface Proposal {
  id: string;
  briefId: string;
  designerId: string;
  price: number;
  days: number;
  message: string;
  status: ProposalStatus;
  /** pipeline column while status is "pending"; missing = "yangi" */
  stage?: ApplicantStage;
  /** private note the customer keeps about this applicant */
  ownerNote?: string;
  createdAt: string;
}

export interface Contract {
  id: string;
  briefId: string;
  proposalId: string;
  designerId: string;
  companyId: string;
  total: number;
  status: "active" | "completed";
  ndaSigned: boolean;
  /**
   * Platform commission (%) taken from the designer on every payout, fixed when the
   * contract starts. The customer pays exactly `total`, no fee on top.
   * Missing on old data = computed with feeFor().
   */
  feePct?: number;
  createdAt: string;
}

/** held = money sits in escrow; submitted = designer delivered, waiting for approval; paid = released */
export type MilestoneStatus = "held" | "submitted" | "paid";

export interface Milestone {
  id: string;
  contractId: string;
  order: number;
  title: string;
  pct: number;
  amount: number;
  status: MilestoneStatus;
  fileUrl?: string;
  fileName?: string;
  sha256?: string;
  note?: string;
  /** company comment when a milestone is sent back */
  changeNote?: string;
  returnedAt?: string;
  submittedAt?: string;
  /** submittedAt + AUTO_RELEASE_HOURS: after this the money is released automatically. */
  autoReleaseAt?: string;
  /** true when the payment went out because the customer did not respond in time */
  autoReleased?: boolean;
  paidAt?: string;
  /** platform commission withheld from this payout (so‘m), set when paid */
  fee?: number;
  /** what this milestone must contain, fixed when the contract is made (old data: see planFor) */
  checklist?: string[];
  /** expected file formats for this milestone */
  formats?: string[];
  /** Jarayon kartasi stage this milestone becomes when the contract completes */
  stage?: StageType;
}

export interface Review {
  id: string;
  contractId: string;
  designerId: string;
  companyId: string;
  /** who wrote it: the customer about the designer (default) or the designer about the customer */
  author?: "company" | "designer";
  rating: number; // 1–5
  text: string;
  createdAt: string;
}

export type ProductType = "andoza" | "print" | "techpack-shablon" | "kapsula" | "3d";
export type License = "shaxsiy" | "tijorat" | "eksklyuziv";

export interface Product {
  id: string;
  designerId: string;
  title: string;
  type: ProductType;
  description: string;
  formats: string[]; // ["PDF", "DXF"]
  sizes?: string; // "XS–XL"
  prices: Partial<Record<License, number>>;
  cover: ArtVariant;
  sales: number;
  rating: number;
  preorder?: { target: number; current: number; endsAt: string };
  fileUrl?: string;
  fileName?: string;
  sha256?: string;
  exclusiveSold?: boolean;
  createdAt: string;
  /** exact cover photo (public/images/photos/<name>.jpg); "" = the drawing; missing = picked from the cover pool */
  photo?: string;
}

export interface Order {
  id: string;
  productId: string;
  buyerId: string;
  license: License;
  price: number;
  /** platform share withheld from the seller (so‘m); the buyer pays `price` only */
  fee?: number;
  createdAt: string;
}

export type JobType = "doimiy" | "amaliyot" | "yarim-stavka" | "masofaviy";

export interface Job {
  id: string;
  companyId: string;
  title: string;
  type: JobType;
  city: string;
  salary: string;
  description: string;
  skills: Skill[];
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  designerId: string;
  note?: string;
  createdAt: string;
}

export interface Challenge {
  id: string;
  kind: "sinov" | "tanlov"; // skill test or open competition
  title: string;
  skill: Skill;
  minutes?: number;
  description: string;
  companyId?: string;
  prize?: string;
  deadline?: string;
}

export interface ChallengeEntry {
  id: string;
  challengeId: string;
  designerId: string;
  fileUrl?: string;
  sha256?: string;
  createdAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  skill?: Skill;
  /** skill test this lesson prepares for */
  challengeId?: string;
  summary: string;
  points: string[];
}

export interface LessonProgress {
  id: string;
  lessonId: string;
  designerId: string;
  completedAt: string;
}

/** A customer's shortlist of designers ("Saqlash", like a GitHub star). */
export interface SavedDesigner {
  id: string;
  userId: string;
  designerId: string;
  createdAt: string;
}

/** A senior designer reviews a junior's process card. */
export interface MentorReview {
  id: string;
  designerId: string;
  mentorId?: string;
  projectId?: string;
  request: string;
  status: "requested" | "done";
  text?: string;
  createdAt: string;
  doneAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  text: string;
  href?: string;
  read: boolean;
  createdAt: string;
}

/** Email + password sign-in. Demo only: the hash lives in the visitor's browser. */
export interface Credential {
  userId: string;
  email: string; // lower-case
  salt: string;
  hash: string; // sha256(salt + ":" + password)
}

export interface DB {
  users: User[];
  credentials: Credential[];
  designers: DesignerProfile[];
  companies: CompanyProfile[];
  projects: Project[];
  stages: Stage[];
  briefs: Brief[];
  proposals: Proposal[];
  contracts: Contract[];
  milestones: Milestone[];
  reviews: Review[];
  products: Product[];
  orders: Order[];
  jobs: Job[];
  applications: Application[];
  challenges: Challenge[];
  challengeEntries: ChallengeEntry[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  mentorReviews: MentorReview[];
  /** optional: older saved demo data may not have it */
  saved?: SavedDesigner[];
  notifications: Notification[];
}

/** Standard return shape for server actions used with <ActionForm>. */
export interface ActionResult {
  ok: boolean;
  message?: string;
  /** optional redirect performed client-side after the toast */
  redirectTo?: string;
  data?: unknown;
}
