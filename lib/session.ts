import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { readDB, useDB } from "./db";
import type { Role, User } from "./types";
import { STORAGE_NS } from "./env";

// Demo session for the static build: the signed-in user id lives in localStorage.
// Demo personas open in one click; own accounts sign in with email + password (lib/actions/auth.ts).

const KEY = `${STORAGE_NS}:uid`;
const EVENT = "andoza-session";

export function getSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setSessionId(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(KEY, id);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Session id; `undefined` while the page is still the static (pre-hydration) shell. */
export function useSessionId(): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(subscribe, getSessionId, () => undefined);
}

/** For actions (plain functions): the signed-in user or null. Kept async like the server version. */
export async function getCurrentUser(): Promise<User | null> {
  return currentUserSync();
}

export function currentUserSync(): User | null {
  const id = getSessionId();
  if (!id) return null;
  return readDB().users.find((u) => u.id === id) ?? null;
}

/** Hook: the signed-in user (null when signed out, undefined before hydration). */
export function useSessionUser(): User | null | undefined {
  const id = useSessionId();
  const db = useDB();
  if (id === undefined) return undefined;
  if (!id) return null;
  return db.users.find((u) => u.id === id) ?? null;
}

/* ---------- inside the (app) area the user is guaranteed ---------- */

export const UserContext = createContext<User | null>(null);

/** The signed-in user. Only use inside app/(app) — the layout renders pages only when signed in. */
export function useUser(): User {
  const u = useContext(UserContext);
  if (!u) throw new Error("useUser() must be used inside the signed-in app layout");
  return u;
}

/** Role guard for pages: returns the user, or null (and redirects to /dashboard) for the wrong role. */
export function useRole(role: Role): User | null {
  const u = useUser();
  const router = useRouter();
  const ok = u.role === role;
  useEffect(() => {
    if (!ok) router.replace("/dashboard");
  }, [ok, router]);
  return ok ? u : null;
}
