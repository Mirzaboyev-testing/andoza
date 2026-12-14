import { useSyncExternalStore } from "react";
import type { DB } from "./types";
import { buildSeed } from "./seed";
import { STORAGE_NS } from "./env";

// Browser database for the static (GitHub Pages) build.
// The whole DB lives in memory and is saved to localStorage, so every visitor
// gets their own demo copy. The API matches the old server version:
//   readDB()  — current snapshot (sync)
//   mutate()  — read-modify-write, then saves and re-renders subscribers
//   useDB()   — React hook: re-renders the component when data changes
// During the static build (no window) everything reads the seed data.

const KEY = `${STORAGE_NS}:db:v5`;
const OLD_KEYS = [`${STORAGE_NS}:db:v1`, `${STORAGE_NS}:db:v2`, `${STORAGE_NS}:db:v3`, `${STORAGE_NS}:db:v4`];

/** Shown once when a save fails (quota exceeded), through the toast provider's "andoza-toast" event. */
const STORAGE_FULL_MESSAGE = "Brauzer xotirasi to‘ldi — o‘zgarishlar saqlanmaydi. «Demo ma’lumotlarini tiklash»ni bosing.";
let warnedFull = false;

let seedCache: DB | null = null;
function seed(): DB {
  if (!seedCache) seedCache = buildSeed();
  return seedCache;
}

let state: DB | null = null;
const listeners = new Set<() => void>();

function load(): DB {
  if (state) return state;
  if (typeof window === "undefined") return seed();
  try {
    OLD_KEYS.forEach((k) => window.localStorage.removeItem(k));
    const raw = window.localStorage.getItem(KEY);
    state = raw ? (JSON.parse(raw) as DB) : structuredClone(seed());
  } catch {
    state = structuredClone(seed());
  }
  return state;
}

function persist(): void {
  if (typeof window === "undefined" || !state) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    warnedFull = false;
  } catch {
    // Quota exceeded or storage blocked: keep working in memory for this session,
    // and tell the visitor once (actions still report success, so changes would silently vanish).
    console.warn("ANDOZA: brauzer xotirasiga saqlab bo‘lmadi, ma’lumotlar faqat shu sessiyada qoladi");
    if (!warnedFull) {
      warnedFull = true;
      // Next tick, so the warning lands after the action's own toast.
      setTimeout(() => window.dispatchEvent(new CustomEvent("andoza-toast", { detail: { text: STORAGE_FULL_MESSAGE, tone: "error", ms: 9000 } })), 0);
    }
  }
}

function emit(): void {
  listeners.forEach((l) => l());
}

export function readDB(): DB {
  return load();
}

/** Read-modify-write on a copy; the copy becomes the new state only if fn doesn't throw. */
export function mutate<T>(fn: (db: DB) => T): T {
  const next = structuredClone(load());
  const result = fn(next);
  state = next;
  persist();
  emit();
  return result;
}

/** Drop all changes and restore the seed data ("Demo ma’lumotlarini tiklash"). */
export function resetDB(): void {
  state = structuredClone(seed());
  persist();
  emit();
}

export function subscribeDB(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null; // another tab changed the data
      cb();
    }
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** React hook: the current DB, re-rendering on every change. */
export function useDB(): DB {
  return useSyncExternalStore(subscribeDB, load, seed);
}

export function newId(prefix: string): string {
  const bytes = new Uint8Array(5);
  globalThis.crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
