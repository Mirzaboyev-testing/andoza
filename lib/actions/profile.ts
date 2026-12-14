import { mutate, newId } from "@/lib/db";
import { currentUserSync } from "@/lib/session";
import { EXPERIENCE_KIND_LABEL } from "@/lib/rules";
import { updateProfile } from "@/lib/actions/portfolio";
import type { ActionResult, ExperienceItem, ExperienceKind } from "@/lib/types";

// Designer profile, LinkedIn part: the experience timeline (ish, ta’lim,
// sertifikat, tanlov) and spoken languages. Runs in the browser against the
// localStorage store.

const NEED_DESIGNER: ActionResult = { ok: false, message: "Tajribani faqat dizayner o‘z profiliga qo‘shadi" };
const MAX_ITEMS = 30;

function text(fd: FormData, key: string, max = 200): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** "2021" or "2021-09" (also "2021-9", "2021.09", "2021/09") → "2021" | "2021-09"; null when invalid. */
function period(raw: string): string | null {
  const m = /^(\d{4})(?:[-./](\d{1,2}))?$/.exec(raw.replace(/\s/g, ""));
  if (!m) return null;
  const year = Number(m[1]);
  if (year < 1950 || year > new Date().getFullYear() + 6) return null;
  if (m[2] === undefined) return m[1]!;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return `${m[1]}-${String(month).padStart(2, "0")}`;
}

/** Months since year 0, for comparing "2021" with "2021-09". */
const monthIndex = (p: string) => Number(p.slice(0, 4)) * 12 + (p.length > 4 ? Number(p.slice(5, 7)) - 1 : 0);

/** This month as a monthIndex: "2026-12" in December 2026. */
function thisMonth(): number {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
}

/* ---------------- saveProfile (edit form: profile + languages) ---------------- */

const MAX_LANGUAGES = 6;

/** "o'zbek, Rus ,rus;  Ingliz (B2)" → ["O‘zbek", "Rus", "Ingliz (B2)"]: trimmed, de-duplicated, at most 6. */
export function parseLanguages(raw: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(/[,;\n]/)) {
    let v = part.replace(/\s+/g, " ").trim().slice(0, 30);
    if (!v) continue;
    v = v.replace(/([OoGg])['`ʻʼ‘’]/g, "$1‘").replace(/['`ʼ]/g, "’");
    v = v.charAt(0).toUpperCase() + v.slice(1);
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= MAX_LANGUAGES) break;
  }
  return out;
}

/** The «Profilni tahrirlash» form: everything updateProfile saves, plus `languages`. */
export async function saveProfile(prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const result = await updateProfile(prev, fd);
  if (!result.ok || !fd.has("languages")) return result;
  const me = currentUserSync();
  if (!me || me.role !== "designer") return NEED_DESIGNER;
  const languages = parseLanguages(text(fd, "languages", 300));
  mutate((db) => {
    const profile = db.designers.find((p) => p.userId === me.id);
    if (profile) profile.languages = languages.length ? languages : undefined;
  });
  return result;
}

/* ---------------- addExperience ---------------- */

export async function addExperience(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const me = currentUserSync();
  if (!me || me.role !== "designer") return NEED_DESIGNER;

  const kind = text(fd, "kind", 20);
  const title = text(fd, "title", 90);
  const org = text(fd, "org", 100);
  const fromRaw = text(fd, "from", 12);
  const toRaw = text(fd, "to", 12);
  const note = text(fd, "note", 300);

  if (!Object.hasOwn(EXPERIENCE_KIND_LABEL, kind)) return { ok: false, message: "Turini tanlang: ish, ta’lim, sertifikat yoki tanlov" };
  if (title.length < 2) return { ok: false, message: "Lavozim, daraja yoki nomni yozing" };
  if (org.length < 2) return { ok: false, message: "Tashkilot yoki o‘quv yurti nomini yozing" };
  const from = period(fromRaw);
  if (!from) return { ok: false, message: "Boshlanish sanasini yozing: 2021 yoki 2021-09" };
  if (monthIndex(from) > thisMonth()) return { ok: false, message: "Boshlanish sanasi kelajakda bo‘lmasin" };
  const to = toRaw ? period(toRaw) : undefined;
  if (to === null) return { ok: false, message: "Tugash sanasini 2025 yoki 2025-06 ko‘rinishida yozing (yoki bo‘sh qoldiring)" };
  if (to && monthIndex(to) < monthIndex(from)) return { ok: false, message: "Tugash sanasi boshlanishdan oldin bo‘lmasin" };

  const item: ExperienceItem = {
    id: newId("x"),
    kind: kind as ExperienceKind,
    title,
    org,
    from,
    to: to || undefined,
    note: note || undefined,
  };

  const result = mutate((db) => {
    const profile = db.designers.find((p) => p.userId === me.id);
    if (!profile) return "missing" as const;
    const list = (profile.experience ??= []);
    if (list.length >= MAX_ITEMS) return "full" as const;
    list.push(item);
    return "ok" as const;
  });
  if (result === "missing") return { ok: false, message: "Profil topilmadi" };
  if (result === "full") return { ok: false, message: `Tajribada ${MAX_ITEMS} tadan ko‘p yozuv bo‘lmasin` };

  return { ok: true, message: `«${title}» ${EXPERIENCE_KIND_LABEL[item.kind].toLowerCase()} bo‘limiga qo‘shildi` };
}

/* ---------------- removeExperience ---------------- */

export async function removeExperience(id: string): Promise<ActionResult> {
  const me = currentUserSync();
  if (!me || me.role !== "designer") return NEED_DESIGNER;
  const removed = mutate((db) => {
    const list = db.designers.find((p) => p.userId === me.id)?.experience;
    const i = list?.findIndex((x) => x.id === id) ?? -1;
    if (!list || i < 0) return null;
    return list.splice(i, 1)[0] ?? null;
  });
  if (!removed) return { ok: false, message: "Yozuv topilmadi yoki allaqachon o‘chirilgan" };
  return { ok: true, message: `«${removed.title}» o‘chirildi` };
}
