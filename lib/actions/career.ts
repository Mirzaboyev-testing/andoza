import { mutate, newId, nowIso, readDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { saveUpload, type SavedFile } from "@/lib/uploads";
import { JOB_TYPE_LABEL, SKILL_LABEL } from "@/lib/labels";
import { dayMonth, shortHash } from "@/lib/format";
import type { ActionResult, JobType, Level, Skill, User } from "@/lib/types";

// Karyera: lessons, mentor reviews, skill tests, open competitions, vacancies.

const JOB_TYPES = Object.keys(JOB_TYPE_LABEL) as JobType[];
const SKILLS = Object.keys(SKILL_LABEL) as Skill[];
/** Levels allowed to review other designers' process cards. */
export const MENTOR_LEVELS: Level[] = ["senior", "art-direktor"];

type Gate = { ok: true; user: User } | { ok: false; error: ActionResult };

async function designerOnly(): Promise<Gate> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: { ok: false, message: "Avval tizimga kiring", redirectTo: "/login" } };
  if (user.role !== "designer") return { ok: false, error: { ok: false, message: "Bu amal faqat dizaynerlar uchun" } };
  return { ok: true, user };
}

/** Mahorat sinovi: upload the work → entry + a verified badge in the Skill Passport (demo: auto-accepted). */
export async function submitChallenge(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const gate = await designerOnly();
  if (!gate.ok) return gate.error;
  const user = gate.user;

  const challengeId = String(formData.get("challengeId") ?? "");
  const challenge = readDB().challenges.find((c) => c.id === challengeId && c.kind === "sinov");
  if (!challenge) return { ok: false, message: "Sinov topilmadi" };

  let saved: SavedFile | null;
  try {
    const raw = formData.get("file");
    saved = await saveUpload(raw instanceof File ? raw : null);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Faylni saqlab bo‘lmadi" };
  }
  if (!saved) return { ok: false, message: "Ish faylini yuklang: belgi faqat isbot bilan beriladi" };
  const file = saved;

  const label = SKILL_LABEL[challenge.skill];
  const result = mutate((db): ActionResult => {
    if (db.challengeEntries.some((e) => e.challengeId === challengeId && e.designerId === user.id)) {
      return { ok: false, message: "Bu sinovni allaqachon topshirgansiz" };
    }
    db.challengeEntries.push({ id: newId("ce"), challengeId, designerId: user.id, fileUrl: file.url || undefined, sha256: file.sha256, createdAt: nowIso() });

    const profile = db.designers.find((p) => p.userId === user.id);
    if (profile) {
      if (!profile.verifiedSkills.includes(challenge.skill)) profile.verifiedSkills.push(challenge.skill);
      if (!profile.skills.includes(challenge.skill)) profile.skills.push(challenge.skill);
      const last = profile.activity.length - 1;
      if (last >= 0) profile.activity[last] = Math.min(4, (profile.activity[last] ?? 0) + 1);
    }

    db.notifications.push({
      id: newId("n"),
      userId: user.id,
      text: `Pasportingizga yangi belgi: ${label}. Ish fayli muhrlandi · ${shortHash(file.sha256)}`,
      href: `/designers/view?slug=${user.slug}`,
      read: false,
      createdAt: nowIso(),
    });
    return { ok: true, message: `${label} belgisi pasportingizga qo‘shildi` };
  });

  return result;
}

/** Ochiq tanlov: register as a participant, the organiser is notified. */
export async function joinCompetition(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const gate = await designerOnly();
  if (!gate.ok) return gate.error;
  const user = gate.user;

  const challengeId = String(formData.get("challengeId") ?? "");
  const result = mutate((db): ActionResult => {
    const ch = db.challenges.find((c) => c.id === challengeId && c.kind === "tanlov");
    if (!ch) return { ok: false, message: "Tanlov topilmadi" };
    if (ch.deadline && new Date(ch.deadline).getTime() < Date.now()) return { ok: false, message: "Tanlov muddati tugagan" };
    if (db.challengeEntries.some((e) => e.challengeId === challengeId && e.designerId === user.id)) {
      return { ok: false, message: "Siz allaqachon qatnashyapsiz" };
    }
    db.challengeEntries.push({ id: newId("ce"), challengeId, designerId: user.id, createdAt: nowIso() });
    if (ch.companyId) {
      db.notifications.push({
        id: newId("n"),
        userId: ch.companyId,
        text: `«${ch.title}» tanloviga yangi ishtirokchi: ${user.name}`,
        href: `/designers/view?slug=${user.slug}`,
        read: false,
        createdAt: nowIso(),
      });
    }
    return { ok: true, message: ch.deadline ? `Tanlovga yozildingiz. Ishni ${dayMonth(ch.deadline)}gacha topshiring` : "Tanlovga yozildingiz" };
  });

  return result;
}

/** Vakansiyaga ariza. */
export async function applyJob(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const gate = await designerOnly();
  if (!gate.ok) return gate.error;
  const user = gate.user;

  const jobId = String(formData.get("jobId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  const result = mutate((db): ActionResult => {
    const job = db.jobs.find((j) => j.id === jobId);
    if (!job) return { ok: false, message: "Vakansiya topilmadi" };
    if (db.applications.some((a) => a.jobId === jobId && a.designerId === user.id)) {
      return { ok: false, message: "Bu vakansiyaga ariza yuborgansiz" };
    }
    db.applications.push({ id: newId("ap"), jobId, designerId: user.id, note: note || undefined, createdAt: nowIso() });
    db.notifications.push({
      id: newId("n"),
      userId: job.companyId,
      text: `«${job.title}» vakansiyasiga ariza: ${user.name}`,
      href: "/jobs",
      read: false,
      createdAt: nowIso(),
    });
    return { ok: true, message: "Ariza yuborildi. Kompaniya profilingizni ko‘radi" };
  });

  return result;
}

/** Company posts a vacancy; up to 3 designers with a matching verified skill get a heads-up. */
export async function createJob(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Avval tizimga kiring", redirectTo: "/login" };
  if (user.role !== "company") return { ok: false, message: "Vakansiyani faqat kompaniya e’lon qiladi" };

  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "") as JobType;
  const city = String(formData.get("city") ?? "").trim() || user.city;
  const salary = String(formData.get("salary") ?? "").trim() || "Kelishiladi";
  const description = String(formData.get("description") ?? "").trim();
  const skills = [...new Set(formData.getAll("skills").map(String))].filter((s): s is Skill => SKILLS.includes(s as Skill));

  if (title.length < 3) return { ok: false, message: "Lavozim nomini yozing" };
  if (!JOB_TYPES.includes(type)) return { ok: false, message: "Ish turini tanlang" };
  if (description.length < 10) return { ok: false, message: "Vazifalarni qisqacha yozing" };
  if (!skills.length) return { ok: false, message: "Kamida bitta mahoratni belgilang" };

  mutate((db) => {
    const id = newId("j");
    db.jobs.push({ id, companyId: user.id, title, type, city, salary, description, skills, createdAt: nowIso() });
    db.designers
      .filter((d) => d.available && d.verifiedSkills.some((s) => skills.includes(s)))
      .slice(0, 3)
      .forEach((d) =>
        db.notifications.push({
          id: newId("n"),
          userId: d.userId,
          text: `Sizga mos vakansiya: ${title} · ${user.name}`,
          href: "/jobs",
          read: false,
          createdAt: nowIso(),
        }),
      );
  });

  return { ok: true, message: "Vakansiya e’lon qilindi" };
}

/** O‘quv markazi: mark a mini-lesson as read (once per designer). */
export async function completeLesson(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const gate = await designerOnly();
  if (!gate.ok) return gate.error;
  const user = gate.user;

  const lessonId = String(formData.get("lessonId") ?? "");
  return mutate((db): ActionResult => {
    const lesson = db.lessons.find((l) => l.id === lessonId);
    if (!lesson) return { ok: false, message: "Dars topilmadi" };
    if (db.lessonProgress.some((p) => p.lessonId === lessonId && p.designerId === user.id)) {
      return { ok: false, message: "Bu dars allaqachon o‘qilgan" };
    }
    db.lessonProgress.push({ id: newId("lp"), lessonId, designerId: user.id, completedAt: nowIso() });

    const profile = db.designers.find((p) => p.userId === user.id);
    if (profile) {
      const last = profile.activity.length - 1;
      if (last >= 0) profile.activity[last] = Math.min(4, (profile.activity[last] ?? 0) + 1);
    }
    const test = lesson.challengeId ? db.challenges.find((c) => c.id === lesson.challengeId) : undefined;
    return { ok: true, message: test ? `Dars o‘qildi. Endi «${test.title}» sinovidan o‘ting` : "Dars o‘qildi" };
  });
}

/** Mentor ko‘rigi: a senior / art-director answers another designer's request. */
export async function submitMentorReview(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const gate = await designerOnly();
  if (!gate.ok) return gate.error;
  const user = gate.user;

  const reviewId = String(formData.get("reviewId") ?? "");
  const text = String(formData.get("text") ?? "").trim().slice(0, 2000);
  if (text.length < 20) return { ok: false, message: "Izoh kamida 20 belgidan iborat bo‘lsin" };

  return mutate((db): ActionResult => {
    const me = db.designers.find((d) => d.userId === user.id);
    if (!me || !MENTOR_LEVELS.includes(me.level)) return { ok: false, message: "Mentor ko‘rigini Senior va Art-direktor yozadi" };
    const review = db.mentorReviews.find((r) => r.id === reviewId);
    if (!review) return { ok: false, message: "So‘rov topilmadi" };
    if (review.designerId === user.id) return { ok: false, message: "O‘z so‘rovingizga javob bera olmaysiz" };
    if (review.status === "done") return { ok: false, message: "Bu so‘rovga allaqachon javob berilgan" };

    review.status = "done";
    review.mentorId = user.id;
    review.text = text;
    review.doneAt = nowIso();

    const project = review.projectId ? db.projects.find((p) => p.id === review.projectId) : undefined;
    db.notifications.push({
      id: newId("n"),
      userId: review.designerId,
      text: `Mentor ko‘rigi tayyor: ${user.name} «${project?.title ?? "jarayon kartasi"}» bo‘yicha izoh yozdi`,
      href: project ? `/portfolio/view?id=${project.id}` : "/jobs#mentor",
      read: false,
      createdAt: nowIso(),
    });
    return { ok: true, message: "Izoh yuborildi. Rahmat, ustoz!" };
  });
}
