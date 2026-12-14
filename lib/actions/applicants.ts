import { mutate, newId, nowIso } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { APPLICANT_STAGES, APPLICANT_STAGE_LABEL, PROPOSAL_LIMIT, activeProposals } from "@/lib/rules";
import type { ActionResult, ApplicantStage, Brief, DB, Notification, Proposal, User } from "@/lib/types";
import { plainName } from "@/components/deal/plan";

// Hiring pipeline on a brief: the owner moves applications between
// yangi → ko‘rildi → saralangan → intervyu, rejects them, and keeps private notes.
// Accepting one (escrow + contract) stays in lib/actions/deals.ts → acceptProposal.
// Same pattern as deals.ts: role check first, party check again inside mutate().

class PipelineError extends Error {}

const fail = (message: string): ActionResult => ({ ok: false, message });

async function owner(): Promise<User | ActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("Avval tizimga kiring");
  if (user.role !== "company") return fail("Bu amal faqat buyurtma egasi uchun");
  return user;
}

const isUser = (x: User | ActionResult): x is User => "role" in x;

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function notify(db: DB, userId: string, text: string, href?: string): void {
  const n: Notification = { id: newId("n"), userId, text, href, read: false, createdAt: nowIso() };
  db.notifications.push(n);
}

function run<T>(fn: (db: DB) => T): T | ActionResult {
  try {
    return mutate(fn);
  } catch (e) {
    if (e instanceof PipelineError) return fail(e.message);
    throw e;
  }
}

/** The application and its brief, only if the signed-in customer owns the brief. */
function ownedProposal(db: DB, proposalId: string, userId: string): { proposal: Proposal; brief: Brief } {
  const proposal = db.proposals.find((p) => p.id === proposalId);
  if (!proposal) throw new PipelineError("Ariza topilmadi");
  const brief = db.briefs.find((b) => b.id === proposal.briefId);
  if (!brief) throw new PipelineError("Buyurtma topilmadi");
  if (brief.companyId !== userId) throw new PipelineError("Bu buyurtma sizga tegishli emas");
  return { proposal, brief };
}

const isStage = (s: string): s is ApplicantStage => (APPLICANT_STAGES as string[]).includes(s);

/* ------------------------------------------------------------------ */
/* Move an application to another pipeline stage                       */
/* ------------------------------------------------------------------ */

/**
 * fd: proposalId, stage (yangi | korildi | saralangan | intervyu), silent? ("1" = no toast,
 * used when opening a new application marks it as seen).
 * A rejected application can be brought back while the brief is still open.
 */
export async function setApplicantStage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await owner();
  if (!isUser(user)) return user;
  const proposalId = str(fd, "proposalId");
  const stage = str(fd, "stage");
  const silent = str(fd, "silent") === "1";
  if (!isStage(stage)) return fail("Bosqich noto‘g‘ri");

  const r = run((db) => {
    const { proposal, brief } = ownedProposal(db, proposalId, user.id);
    if (brief.status !== "open") throw new PipelineError("Dizayner tanlangan, arizalar yopilgan");
    if (proposal.status === "accepted") throw new PipelineError("Bu dizayner allaqachon tanlangan");

    const restored = proposal.status === "rejected";
    // a rejected application freed its slot; it can come back only if a slot is free again
    if (restored && activeProposals(db.proposals, brief.id).length >= PROPOSAL_LIMIT)
      throw new PipelineError(`Buyurtmada ${PROPOSAL_LIMIT} ta faol ariza bor: qaytarish uchun avval bittasini rad eting`);
    const from = proposal.stage ?? "yangi";
    if (!restored && from === stage) return { name: "", changed: false };

    proposal.status = "pending";
    proposal.stage = stage;

    const designer = db.users.find((u) => u.id === proposal.designerId);
    const href = `/briefs/view?id=${brief.id}`;
    const who = plainName(user.name);
    if (stage === "saralangan")
      notify(db, proposal.designerId, `«${brief.title}»: ${who} arizangizni saraladi. Siz qisqa ro‘yxatdasiz`, href);
    else if (stage === "intervyu")
      notify(db, proposal.designerId, `«${brief.title}»: ${who} sizni intervyu bosqichiga o‘tkazdi. Siz yakuniy ro‘yxatdasiz, natija bildirishnomada keladi`, href);
    else if (restored)
      notify(db, proposal.designerId, `«${brief.title}»: ${who} arizangizni qayta ko‘rib chiqmoqda`, href);
    return { name: designer?.name ?? "Dizayner", changed: true };
  });
  if (!("changed" in r)) return r;
  if (!r.changed || silent) return { ok: true };
  return { ok: true, message: `${r.name}: «${APPLICANT_STAGE_LABEL[stage]}»` };
}

/* ------------------------------------------------------------------ */
/* Reject an application (the designer gets a polite notification)      */
/* ------------------------------------------------------------------ */

/** fd: proposalId, note? (optional short message to the designer, max 200) */
export async function rejectApplicant(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await owner();
  if (!isUser(user)) return user;
  const proposalId = str(fd, "proposalId");
  const note = str(fd, "note");
  if (note.length > 200) return fail("Izoh 200 belgidan oshmasin");

  const r = run((db) => {
    const { proposal, brief } = ownedProposal(db, proposalId, user.id);
    if (brief.status !== "open") throw new PipelineError("Dizayner tanlangan, arizalar yopilgan");
    if (proposal.status === "accepted") throw new PipelineError("Tanlangan dizaynerni rad etib bo‘lmaydi");
    if (proposal.status === "rejected") throw new PipelineError("Bu ariza allaqachon rad etilgan");

    // Stage is kept, so "Qayta ko‘rish" can bring the application back where it was.
    proposal.status = "rejected";
    const designer = db.users.find((u) => u.id === proposal.designerId);
    notify(
      db,
      proposal.designerId,
      `«${brief.title}»: ${plainName(user.name)} arizangizni rad etdi${note ? `: «${note}»` : ""}. Vaqtingiz uchun rahmat, sizga mos boshqa buyurtmalar bor`,
      `/briefs/view?id=${brief.id}`,
    );
    return { name: designer?.name ?? "Dizayner" };
  });
  if (!("name" in r)) return r;
  return { ok: true, message: `${r.name}ning arizasi rad etildi. Dizaynerga xabar yuborildi` };
}

/* ------------------------------------------------------------------ */
/* Private note about an applicant (never shown to the designer)        */
/* ------------------------------------------------------------------ */

/** fd: proposalId, note (empty = delete, max 500) */
export async function saveOwnerNote(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const user = await owner();
  if (!isUser(user)) return user;
  const proposalId = str(fd, "proposalId");
  const note = str(fd, "note");
  if (note.length > 500) return fail("Eslatma 500 belgidan oshmasin");

  const r = run((db) => {
    const { proposal } = ownedProposal(db, proposalId, user.id);
    proposal.ownerNote = note || undefined;
    return { saved: Boolean(note) };
  });
  if (!("saved" in r)) return r;
  return { ok: true, message: r.saved ? "Eslatma saqlandi. Uni faqat siz ko‘rasiz" : "Eslatma o‘chirildi" };
}
