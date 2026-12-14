import type { ArtVariant, Level, ServicePackage, Specialty, StageType } from "@/lib/types";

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

/**
 * Accepted orders needed to reach the next level (see LEVEL_RULE). Senior → Art-direktor
 * is not about an order count (team and collection), so it has no target: show the rule only.
 */
export const NEXT_LEVEL_TARGET: Partial<Record<Level, number>> = {
  talaba: 3,
  junior: 10,
  middle: 25,
};

export const UPLOAD_ACCEPT = "image/*,.pdf,.dxf,.zprj,.ai,.svg,.dst";
export const MAX_UPLOAD_MB = 10;

/** Normalise Uzbek apostrophe variants and case for search. */
export function normalizeUz(s: string): string {
  return s.toLowerCase().replace(/[‘’ʻʼ'`´]/g, "'").trim();
}

/* ---------------- Xizmat paketlari ---------------- */

export const PACKAGE_TIERS: ServicePackage["tier"][] = ["asosiy", "standart", "pro"];

export const TIER_LABEL: Record<ServicePackage["tier"], string> = {
  asosiy: "Asosiy",
  standart: "Standart",
  pro: "Pro",
};

type PackageTemplate = { title: string; share: number; days: number; deliverables: string[] };

/**
 * Package templates per specialty (Asosiy / Standart / Pro). `share` scales the
 * designer's rateFrom. Deliverables run from the first result to the final one:
 * contracts built from a package map the first item to milestone 1, the middle
 * ones to milestone 2 and the last one to milestone 3.
 */
const PACKAGE_TEMPLATES: Record<"texnik" | "stilist" | "kashta" | "print" | "3d" | "trikotaj", [PackageTemplate, PackageTemplate, PackageTemplate]> = {
  // texnik, konstruktor, fashion
  texnik: [
    { title: "Eskiz + texnik chizma", share: 0.25, days: 4, deliverables: ["2 ta rangli eskiz", "Tanlangan eskizga 1 marta tuzatish", "Old/orqa texnik chizma (flat)"] },
    { title: "To‘liq tech pack", share: 0.6, days: 7, deliverables: ["Eskiz va texnik chizma", "BOM: mato va furnitura", "POM: o‘lcham jadvali", "Tech pack PDF, fabrikaga tayyor"] },
    { title: "Tech pack + andoza + grading", share: 1, days: 12, deliverables: ["To‘liq tech pack", "DXF andoza", "Grading S–XL", "Namuna nazorati"] },
  ],
  stilist: [
    { title: "1 obraz", share: 0.25, days: 3, deliverables: ["Obraz g‘oyasi va moodboard", "Kiyim va aksessuar tanlovi", "Obraz kartasi: surat va ro‘yxat"] },
    { title: "Lookbook, 6 obraz", share: 0.6, days: 7, deliverables: ["Konsepsiya va moodboard", "6 obraz uchun kiyim tanlovi", "Lookbook kartalari (PDF)"] },
    { title: "Kampaniya + syomka kuni", share: 1, days: 14, deliverables: ["Kampaniya konsepsiyasi", "10 obraz: kiyim va aksessuarlar", "Syomka kuni stilistikasi"] },
  ],
  kashta: [
    { title: "Naqsh eskizi", share: 0.25, days: 5, deliverables: ["Motiv va rang palitrasi", "2 ta naqsh eskizi", "Tanlangan naqsh, real o‘lchamda"] },
    { title: "Kashta xaritasi (DST)", share: 0.6, days: 10, deliverables: ["Naqsh eskizi", "Wilcom’da raqamlashtirish", "DST fayl, ip va rang xaritasi"] },
    { title: "Naqsh + namuna", share: 1, days: 21, deliverables: ["Naqsh eskizi", "Kashta xaritasi (DST)", "Mato ustida namuna kashta"] },
  ],
  print: [
    { title: "1 print + 3 rang", share: 0.25, days: 4, deliverables: ["Motiv eskizi", "Print fayli (TIFF, 300 dpi)", "3 ta rang varianti"] },
    { title: "6 printli kolleksiya", share: 0.6, days: 10, deliverables: ["Moodboard va rang palitrasi", "6 ta print eskizi", "Print fayllari (TIFF, rapport bilan)"] },
    { title: "Seamless to‘plam", share: 1, days: 14, deliverables: ["Konsepsiya va palitra", "12 ta seamless naqsh", "Har biriga 4 rang varianti", "Bosmaga tayyor fayllar (TIFF, CMYK)"] },
  ],
  "3d": [
    { title: "1 CLO model", share: 0.25, days: 4, deliverables: ["Andoza CLO 3D’ga ko‘chirildi", "Mato xossalari sozlandi", "3D render: old, orqa, yon"] },
    { title: "3D namuna + fitting", share: 0.6, days: 7, deliverables: ["CLO 3D model", "Avatarda fitting: S, M, L", "Tuzatilgan model va 360° render"] },
    { title: "ZPRJ + tech pack", share: 1, days: 12, deliverables: ["CLO 3D model va fitting", "Rang variantlari, 360° render", "ZPRJ fayl va tech pack PDF"] },
  ],
  trikotaj: [
    { title: "Eskiz + to‘quv chizmasi", share: 0.25, days: 4, deliverables: ["2 ta eskiz va ip tanlovi", "To‘quv turi va zichligi", "Old/orqa texnik chizma"] },
    { title: "Trikotaj tech pack", share: 0.6, days: 8, deliverables: ["Eskiz va texnik chizma", "Ip, zichlik va to‘quv xaritasi", "Trikotaj tech pack (PDF)"] },
    { title: "Tech pack + grading + namuna", share: 1, days: 14, deliverables: ["Trikotaj tech pack", "O‘lcham jadvali va grading", "Mashina to‘quvi namunasi nazorati"] },
  ],
};

/** Which template a designer gets: by their first specialty (technical, konstruktor and fashion share one). */
function templateFor(specialties: Specialty[] = []): keyof typeof PACKAGE_TEMPLATES {
  const first = specialties[0];
  return first === "stilist" || first === "kashta" || first === "print" || first === "3d" || first === "trikotaj" ? first : "texnik";
}

/**
 * Starter packages for designers who have none yet (the seed uses the same templates).
 * Pass the specialties so a stylist does not get DXF and grading.
 */
export function defaultPackages(userId: string, rateFrom: number, specialties?: Specialty[]): ServicePackage[] {
  const round = (n: number) => Math.max(100_000, Math.round(n / 100_000) * 100_000);
  return PACKAGE_TEMPLATES[templateFor(specialties)].map((t, i) => ({
    id: `${userId}_pk${i + 1}`,
    tier: PACKAGE_TIERS[i]!,
    title: t.title,
    price: round(rateFrom * t.share),
    days: t.days,
    deliverables: [...t.deliverables],
  }));
}

/** Season code for a delivery date: Mar–Aug → SS, Sep–Feb → AW. */
export function seasonFor(date: Date): string {
  const m = date.getMonth();
  const yy = date.getFullYear() % 100;
  if (m >= 2 && m <= 7) return `SS${yy}`;
  return m >= 8 ? `AW${yy}` : `AW${yy - 1}`;
}

export const DAY_MS = 86_400_000;
