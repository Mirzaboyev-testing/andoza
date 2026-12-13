import { mutate, newId, nowIso, readDB, resetDB } from "@/lib/db";
import { currentUserSync, setSessionId } from "@/lib/session";
import { withBase } from "@/lib/env";
import { slugify } from "@/lib/format";
import type { ActionResult, CompanyKind, Role, Specialty } from "@/lib/types";

// Account actions (browser version). Navigation after login/logout is a full page
// load so every page starts from a clean state.

function go(path: string) {
  window.location.assign(withBase(path));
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
  go("/login/");
}

/** Create a new designer or customer account (no password in the MVP). */
export async function register(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const role = (formData.get("role") === "company" ? "company" : "designer") as Role;
  const name = String(formData.get("name") ?? "").trim();
  const city = String(formData.get("city") ?? "Toshkent").trim() || "Toshkent";
  if (name.length < 3) return { ok: false, message: "Ismni to‘liq kiriting" };

  const id = mutate((db) => {
    let slug = slugify(name) || "foydalanuvchi";
    while (db.users.some((u) => u.slug === slug)) slug = `${slug}-${Math.floor(Math.random() * 90 + 10)}`;
    const uid = newId(role === "designer" ? "u" : "c");
    db.users.push({ id: uid, role, name, slug, city, hue: Math.floor(Math.random() * 360), createdAt: nowIso() });
    if (role === "designer") {
      const specialty = (String(formData.get("specialty") ?? "fashion") as Specialty) || "fashion";
      db.designers.push({
        userId: uid,
        title: String(formData.get("title") ?? "").trim() || "Fashion dizayner",
        specialties: [specialty],
        skills: ["eskiz"],
        verifiedSkills: [],
        styleDna: [
          { style: "minimalizm", pct: 50 },
          { style: "milliy", pct: 50 },
        ],
        level: "talaba",
        rateFrom: 1_500_000,
        rateTo: 4_000_000,
        available: true,
        views: 0,
        onTime: 100,
        activity: Array.from({ length: 182 }, (_, i) => (i > 170 ? 1 : 0)),
        covers: ["paper", "ikat", "pleat", "silk", "weave"],
      });
    } else {
      const kind = (String(formData.get("kind") ?? "shaxsiy") as CompanyKind) || "shaxsiy";
      db.companies.push({ userId: uid, kind, about: "", balance: 25_000_000 });
    }
    return uid;
  });

  setSessionId(id);
  return { ok: true, message: "Xush kelibsiz! Hisob yaratildi", redirectTo: "/dashboard" };
}

export async function markNotificationsRead(): Promise<void> {
  const me = currentUserSync();
  if (!me) return;
  mutate((db) => {
    db.notifications.forEach((n) => {
      if (n.userId === me.id) n.read = true;
    });
  });
}

/** Restore the seed data so the demo can be shown again from the start. */
export async function resetDemo(): Promise<void> {
  resetDB();
  go("/dashboard/");
}
