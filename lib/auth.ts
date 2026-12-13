import { sha256Sync } from "./sha256";

// Small helpers for email + password accounts (browser demo).
// Passwords are salted and hashed before they are stored, but everything lives in
// the visitor's own browser — this is a demo account system, not real security.

export const DEMO_PASSWORD = "demo1234";
export const DEMO_EMAIL_DOMAIN = "demo.andoza";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function hashPassword(password: string, salt: string): string {
  return sha256Sync(new TextEncoder().encode(`${salt}:${password}`));
}

export function newSalt(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 0–4 strength score with a short Uzbek label, for the sign-up meter. */
export function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: "" };
  if (pw.length < 6) return { score: 0, label: "Kamida 6 belgi" };
  let score = 1;
  if (pw.length >= 10) score++;
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) score++;
  if (/[A-Z]/.test(pw) || /[^a-zA-Z0-9]/.test(pw)) score++;
  const label = ["", "Kuchsiz", "O‘rtacha", "Yaxshi", "Kuchli"][score] ?? "";
  return { score, label };
}
