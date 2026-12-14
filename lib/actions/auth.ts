import { mutate, newId, nowIso, readDB, resetDB } from "@/lib/db";
import { currentUserSync, getSessionId, setSessionId } from "@/lib/session";
import { withBase } from "@/lib/env";
import { slugify } from "@/lib/format";
import { hashPassword, isEmail, newSalt, normalizeEmail } from "@/lib/auth";
import { SPECIALTY_LABEL } from "@/lib/labels";
import type { ActionResult, ArtVariant, CompanyKind, Level, Role, Skill, Specialty, Style } from "@/lib/types";

// Account actions (browser version).

function go(path: string) {
  window.location.assign(withBase(path));
}

function hasControlChars(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}

/** The path part of a same-site URL: "/" not followed by "/" or a backslash; no backslashes or whitespace. */
function isLocalPath(path: string): boolean {
  return /^\/(?![/\\])/.test(path) && !/[\\\s]/.test(path) && !hasControlChars(path);
}

/**
 * Only same-site paths are allowed as a post-login destination. The path part is
 * also checked after percent-decoding, so "/\evil.com", "/%5Cevil.com" or "/%2F%2Fevil.com"
 * are refused. The query may hold spaces (e.g. /briefs/new?text=Yozgi ko‘ylak…).
 */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || hasControlChars(next)) return fallback;
  let path = next.split(/[?#]/)[0] ?? "";
  for (let i = 0; i < 4; i++) {
    if (!isLocalPath(path)) return fallback;
    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      return fallback;
    }
    if (decoded === path) return next;
    path = decoded;
  }
  return fallback;
}

/* ---------------- sign in ---------------- */

export interface SignInResult extends ActionResult {
  field?: "email" | "password";
}

export async function signIn(emailRaw: string, password: string, next?: string | null): Promise<SignInResult> {
  const email = normalizeEmail(emailRaw);
  if (!isEmail(email)) return { ok: false, field: "email", message: "Email manzilini to‘g‘ri kiriting" };
  if (!password) return { ok: false, field: "password", message: "Parolni kiriting" };
  const db = readDB();
  const cred = db.credentials.find((c) => c.email === email);
  if (!cred) return { ok: false, field: "email", message: "Bu email bilan hisob topilmadi. Ro‘yxatdan o‘ting yoki demo hisobni tanlang." };
  if (cred.hash !== hashPassword(password, cred.salt)) return { ok: false, field: "password", message: "Parol noto‘g‘ri" };
  const user = db.users.find((u) => u.id === cred.userId);
  if (!user) return { ok: false, message: "Hisob topilmadi" };
  setSessionId(user.id);
  return { ok: true, message: `Xush kelibsiz, ${user.name.split(" ")[0]}`, redirectTo: safeNext(next) };
}

/** One-click demo login. Works as <form action={loginAs}> with a hidden userId input. */
export async function loginAs(formData: FormData): Promise<void> {
  const id = String(formData.get("userId") ?? "");
  if (!readDB().users.some((u) => u.id === id)) return;
  setSessionId(id);
  go("/dashboard/");
}

export async function logout(): Promise<void> {
  setSessionId(null);
  go("/login/?mode=signin");
}

/* ---------------- sign up ---------------- */

export interface SignUpInput {
  role: Role;
  name: string;
  email: string;
  password: string;
  city: string;
  // designer
  specialties?: Specialty[];
  skills?: Skill[];
  styles?: Style[];
  available?: boolean;
  level?: Level;
  // customer
  kind?: CompanyKind;
  need?: string;
  /** where to go after sign-up (a deep link the visitor opened while signed out) */
  next?: string | null;
}

/** Levels a new designer can pick at sign-up (art-direktor is earned, not chosen). */
export const SIGNUP_LEVELS: Level[] = ["talaba", "junior", "middle", "senior"];

const STYLE_COVERS: Record<Style, ArtVariant[]> = {
  minimalizm: ["studio", "linen"],
  milliy: ["ikatDress", "ikat"],
  streetwear: ["denim", "knit"],
  klassika: ["weave", "paper"],
  avangard: ["trio", "pleat"],
  romantik: ["pleat", "silk"],
  sport: ["knit", "denim"],
};

/** Validate one step of the sign-up form; returns field → message. */
export function validateAccount(input: Pick<SignUpInput, "role" | "name" | "email" | "password">): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 3) errors.name = input.role === "designer" ? "Ism va familiyani kiriting" : "Ism yoki kompaniya nomini kiriting";
  const email = normalizeEmail(input.email);
  if (!isEmail(email)) errors.email = "Email manzilini to‘g‘ri kiriting";
  else if (readDB().credentials.some((c) => c.email === email)) errors.email = "Bu email bilan hisob bor. Kirish bo‘limidan kiring.";
  if (input.password.length < 6) errors.password = "Parol kamida 6 belgidan iborat bo‘lsin";
  return errors;
}

export async function signUp(input: SignUpInput): Promise<ActionResult> {
  const errors = validateAccount(input);
  const first = Object.values(errors)[0];
  if (first) return { ok: false, message: first };

  const email = normalizeEmail(input.email);
  const name = input.name.trim();
  const city = input.city.trim() || "Toshkent";

  const id = mutate((db) => {
    let slug = slugify(name) || "foydalanuvchi";
    while (db.users.some((u) => u.slug === slug)) slug = `${slug}-${Math.floor(Math.random() * 90 + 10)}`;
    const uid = newId(input.role === "designer" ? "u" : "c");
    db.users.push({ id: uid, role: input.role, name, slug, city, email, hue: Math.floor(Math.random() * 360), createdAt: nowIso() });
    const salt = newSalt();
    db.credentials.push({ userId: uid, email, salt, hash: hashPassword(input.password, salt) });

    if (input.role === "designer") {
      const specialties: Specialty[] = input.specialties?.length ? input.specialties.slice(0, 2) : ["fashion"];
      const styles: Style[] = input.styles?.length ? input.styles.slice(0, 3) : ["minimalizm", "milliy"];
      const share = Math.floor(100 / styles.length);
      const covers = styles.flatMap((s) => STYLE_COVERS[s]);
      while (covers.length < 5) covers.push((["paper", "silk", "weave", "pleat", "linen"] as ArtVariant[])[covers.length % 5]!);
      db.designers.push({
        userId: uid,
        title: specialties.map((s) => SPECIALTY_LABEL[s]).join(" · "),
        specialties,
        skills: input.skills?.length ? input.skills : ["eskiz"],
        verifiedSkills: [],
        styleDna: styles.map((style, i) => ({ style, pct: i === 0 ? 100 - share * (styles.length - 1) : share })),
        level: input.level && SIGNUP_LEVELS.includes(input.level) ? input.level : "talaba",
        rateFrom: 1_500_000,
        rateTo: 4_000_000,
        available: input.available ?? true,
        views: 0,
        onTime: 100,
        activity: Array.from({ length: 182 }, (_, i) => (i === 181 ? 1 : 0)),
        covers: covers.slice(0, 5),
      });
    } else {
      const kind: CompanyKind = input.kind ?? "shaxsiy";
      db.companies.push({ userId: uid, kind, about: input.need?.trim() ?? "", balance: kind === "shaxsiy" ? 15_000_000 : 30_000_000 });
    }
    db.notifications.push({
      id: newId("n"),
      userId: uid,
      text: input.role === "designer" ? "Xush kelibsiz! Birinchi jarayon kartangizni qo‘shing — kompaniyalar shuni ko‘radi." : "Xush kelibsiz! Bir jumlada buyurtma yozing — AI qolganini to‘ldiradi.",
      href: input.role === "designer" ? "/portfolio/new" : "/briefs/new",
      read: false,
      createdAt: nowIso(),
    });
    return uid;
  });

  setSessionId(id);
  const need = input.need?.trim();
  return {
    ok: true,
    message: `Hisob ochildi. Xush kelibsiz, ${name.split(" ")[0]}!`,
    redirectTo: input.role === "company" && need ? `/briefs/new?text=${encodeURIComponent(need)}` : safeNext(input.next),
  };
}

/* ---------------- misc ---------------- */

export async function markNotificationsRead(): Promise<void> {
  const me = currentUserSync();
  if (!me) return;
  mutate((db) => {
    db.notifications.forEach((n) => {
      if (n.userId === me.id) n.read = true;
    });
  });
}

/**
 * Restore the seed data so the demo can be shown again from the start (asks first).
 * Then opens the dashboard, or stays on the current page with `{ stay: true }` (/demo).
 * Resolves to false when the visitor cancels.
 */
export async function resetDemo({ stay = false }: { stay?: boolean } = {}): Promise<boolean> {
  if (!window.confirm("Barcha o‘zgarishlar va siz ochgan hisoblar o‘chadi. Davom etasizmi?")) return false;
  resetDB();
  // An account opened in this browser is gone after the reset: sign out instead of a dead session.
  const id = getSessionId();
  const gone = Boolean(id && !readDB().users.some((u) => u.id === id));
  if (gone) setSessionId(null);
  if (!stay) go(gone ? "/login/?mode=signin" : "/dashboard/");
  return true;
}
