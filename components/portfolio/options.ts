import type { ArtVariant, Level, StageType } from "@/lib/types";

// Shared constants for the Ko‘rsat module (portfolio, profile, process card).
// Plain module: safe to import from server actions, server and client components.

export const SEASONS = ["AW26", "SS27", "AW27", "SS28"] as const;
export type Season = (typeof SEASONS)[number];

export const SEASON_LABEL: Record<Season, string> = {
  AW26: "Kuz–qish 2026",
  SS27: "Bahor–yoz 2027",
  AW27: "Kuz–qish 2027",
  SS28: "Bahor–yoz 2028",
};

/** Cover swatches offered when a designer opens a new Process Card. */
export const COVER_OPTIONS: { variant: ArtVariant; label: string }[] = [
  { variant: "studio", label: "Studiya" },
  { variant: "ikatDress", label: "Atlas ko‘ylak" },
  { variant: "ikat", label: "Ikat mato" },
  { variant: "pleat", label: "Plisse" },
  { variant: "silk", label: "Shoyi" },
  { variant: "knit", label: "Trikotaj" },
  { variant: "weave", label: "Jun to‘quv" },
  { variant: "linen", label: "Zig‘ir" },
  { variant: "denim", label: "Denim" },
  { variant: "paper", label: "Andoza" },
  { variant: "look", label: "Lookbook" },
  { variant: "trio", label: "Kapsula" },
];

/** What each stage proves — shown when a stage has no note and in the upload modal. */
export const STAGE_HINT: Record<StageType, string> = {
  moodboard: "Rang, mato va kayfiyat manbalari",
  sketch: "Siluet va detallar, qo‘lda yoki planshetda",
  flat: "Old va orqa ko‘rinish, texnik chizma",
  techpack: "O‘lchamlar, materiallar, tikuv ko‘rsatmalari",
  pattern: "Andoza va o‘lchamlar bo‘yicha grading",
  sample: "Fizik yoki CLO 3D namuna",
  lookbook: "Yakuniy suratlar, kampaniya",
};

export const STAGE_NOTE_PLACEHOLDER: Record<StageType, string> = {
  moodboard: "Masalan: Buxoro atlasi, indigo va za’faron ranglari",
  sketch: "Masalan: 3 ta siluet, tanlangani — trench",
  flat: "Masalan: yoqa va cho‘ntak detallari bilan",
  techpack: "Masalan: 14 varaq, o‘lcham jadvali S–XL",
  pattern: "Masalan: DXF, 5 o‘lcham, choklar 1 sm",
  sample: "Masalan: birinchi namuna, yengi 1 sm qisqartirildi",
  lookbook: "Masalan: studiya suratlari, 6 obraz",
};

/** Accepted orders needed to reach the next level (see LEVEL_RULE). */
export const NEXT_LEVEL_TARGET: Partial<Record<Level, number>> = {
  talaba: 3,
  junior: 10,
  middle: 25,
  senior: 40,
};

export const UPLOAD_ACCEPT = "image/*,.pdf,.dxf,.zprj,.ai,.svg,.dst";
export const MAX_UPLOAD_MB = 10;

/** Normalise Uzbek apostrophe variants and case for search. */
export function normalizeUz(s: string): string {
  return s.toLowerCase().replace(/[‘’ʻʼ'`´]/g, "'").trim();
}
