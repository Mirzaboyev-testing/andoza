// Formatting helpers (Uzbek conventions). Safe for server and client.

const MONTHS = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

/** 8500000 -> "8 500 000 so‘m" */
export function som(n: number): string {
  return `${Math.round(n).toLocaleString("ru-RU").replace(/ /g, " ")} so‘m`;
}

/** 8500000 -> "8,5 mln so‘m"; 350000 -> "350 ming so‘m" */
export function somShort(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    const s = (Math.round(v * 10) / 10).toString().replace(".", ",");
    return `${s} mln so‘m`;
  }
  if (n >= 1000) return `${Math.round(n / 1000)} ming so‘m`;
  return `${n} so‘m`;
}

/** "7–10 mln so‘m" */
export function somRange(from: number, to: number): string {
  if (from >= 1_000_000 && to >= 1_000_000) {
    const f = (Math.round((from / 1_000_000) * 10) / 10).toString().replace(".", ",");
    const t = (Math.round((to / 1_000_000) * 10) / 10).toString().replace(".", ",");
    return from === to ? `${f} mln so‘m` : `${f}–${t} mln so‘m`;
  }
  return from === to ? somShort(from) : `${somShort(from)} – ${somShort(to)}`;
}

/** "2027-05-31" -> "31-may, 2027" */
export function dateUz(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
}

/** "31-may" (no year) */
export function dayMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()}-${MONTHS[d.getMonth()]}`;
}

/** "03.11.2026 · 14:22" — used on authorship seals */
export function stamp(iso: string): string {
  const d = new Date(iso);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function timeAgo(iso: string, now: Date = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "hozirgina";
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} kun oldin`;
  return dateUz(iso);
}

export function daysLeft(iso: string, now: Date = new Date()): number {
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86400000);
}

/** "Dilnoza Karimova" -> "DK" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** "9f2c4e…a71e" — shortened hash for seals */
export function shortHash(h: string): string {
  return h.length > 12 ? `${h.slice(0, 4)}…${h.slice(-4)}` : h;
}

/** Uzbek-safe slug */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’ʻʼ'`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Is this upload an image we can preview? Safe on client and server. */
export function isImage(type?: string, name?: string): boolean {
  if (type?.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(name ?? "");
}
