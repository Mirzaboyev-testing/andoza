import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readDB } from "./db";
import type { Role, User } from "./types";

// Demo session: the signed-in user id lives in an httpOnly cookie.
// No passwords in the MVP — the login page lets judges pick a persona in one click.

export const SESSION_COOKIE = "andoza_uid";

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  if (!id) return null;
  return readDB().users.find((u) => u.id === id) ?? null;
}

/** Use in pages/layouts/actions that need a signed-in user. Redirects to /login otherwise. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Same as requireUser, but also checks the role. Wrong role → /dashboard. */
export async function requireRole(role: Role): Promise<User> {
  const user = await requireUser();
  if (user.role !== role) redirect("/dashboard");
  return user;
}
