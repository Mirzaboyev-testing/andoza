import type {
  CompanyKind,
  JobType,
  Level,
  License,
  ProductType,
  Skill,
  Specialty,
  StageType,
  Style,
} from "./types";

// Uzbek (Latin) display labels. Use these everywhere instead of hard-coding strings.

export const SKILL_LABEL: Record<Skill, string> = {
  "tech-pack": "Tech pack",
  "andoza-dxf": "Andoza (DXF)",
  "clo-3d": "CLO 3D",
  grading: "Grading",
  illustrator: "Illustrator",
  eskiz: "Eskiz",
  "print-dizayn": "Print dizayn",
  trikotaj: "Trikotaj",
  kashta: "Kashta, zardo‘zlik",
  stilistika: "Stilistika",
  gerber: "Gerber AccuMark",
  grafis: "Grafis",
  "gemini-cad": "Gemini CAD",
  lectra: "Lectra Modaris",
  assyst: "Assyst",
  marvelous: "Marvelous Designer",
  browzwear: "Browzwear",
  coreldraw: "CorelDRAW",
  wilcom: "Wilcom (kashta)",
};

/** Craft skills vs. software, for grouped pickers. */
export const SKILL_GROUPS: { title: string; skills: Skill[] }[] = [
  { title: "Ko‘nikmalar", skills: ["eskiz", "tech-pack", "andoza-dxf", "grading", "print-dizayn", "trikotaj", "kashta", "stilistika"] },
  {
    title: "Dasturlar (CAD)",
    skills: ["grafis", "gemini-cad", "gerber", "lectra", "assyst", "clo-3d", "marvelous", "browzwear", "illustrator", "coreldraw", "wilcom"],
  },
];

export const STYLE_LABEL: Record<Style, string> = {
  minimalizm: "Minimalizm",
  milliy: "Milliy naqsh",
  streetwear: "Streetwear",
  klassika: "Klassika",
  avangard: "Avangard",
  romantik: "Romantik",
  sport: "Sport",
};

export const SPECIALTY_LABEL: Record<Specialty, string> = {
  fashion: "Fashion dizayner",
  konstruktor: "Konstruktor-modelyer",
  texnik: "Texnik dizayner",
  print: "Print va tekstil dizayner",
  "3d": "3D dizayner (CLO)",
  stilist: "Stilist",
  kashta: "Kashtachi, zardo‘z",
  trikotaj: "Trikotaj dizayneri",
};

export const LEVEL_LABEL: Record<Level, string> = {
  talaba: "Talaba",
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  "art-direktor": "Art-direktor",
};

export const LEVEL_ORDER: Level[] = ["talaba", "junior", "middle", "senior", "art-direktor"];

/** What it takes to reach each level (Karyera yo‘li). */
export const LEVEL_RULE: Record<Level, string> = {
  talaba: "Profil va 1 ta jarayon kartasi",
  junior: "3 ta qabul qilingan buyurtma",
  middle: "10 ta buyurtma, reyting 4,5+",
  senior: "25 ta buyurtma, 2 ta fabrika loyihasi",
  "art-direktor": "Jamoa boshqargan, kolleksiya chiqargan",
};

export const STAGE_ORDER: StageType[] = [
  "moodboard",
  "sketch",
  "flat",
  "techpack",
  "pattern",
  "sample",
  "lookbook",
];

export const STAGE_LABEL: Record<StageType, string> = {
  moodboard: "Moodboard",
  sketch: "Eskiz",
  flat: "Texnik chizma",
  techpack: "Tech pack",
  pattern: "Andoza",
  sample: "Namuna",
  lookbook: "Lookbook",
};

/** Typical file formats per stage — the file itself is the proof. */
export const STAGE_FORMATS: Record<StageType, string> = {
  moodboard: "JPG",
  sketch: "PNG",
  flat: "SVG · AI",
  techpack: "PDF",
  pattern: "DXF",
  sample: "JPG · ZPRJ",
  lookbook: "JPG",
};

export const PRODUCT_TYPE_LABEL: Record<ProductType, string> = {
  andoza: "Andoza",
  print: "Print",
  "techpack-shablon": "Tech pack shabloni",
  kapsula: "Kapsula kolleksiya",
  "3d": "3D model",
};

export const LICENSE_LABEL: Record<License, string> = {
  shaxsiy: "Shaxsiy",
  tijorat: "Tijorat",
  eksklyuziv: "Eksklyuziv",
};

export const LICENSE_RULE: Record<License, string> = {
  shaxsiy: "Xaridor o‘zi uchun tikadi. Sotish uchun emas.",
  tijorat: "Brend cheklangan partiyada ishlatadi, 500 donagacha.",
  eksklyuziv: "Barcha huquq xaridorga o‘tadi, dizayn do‘kondan olinadi.",
};

/** License rule for a product; a ready-made garment (formats: «Tayyor kiyim») is worn, not sewn by the buyer. */
export function licenseRule(license: License, readyMade = false): string {
  return readyMade && license === "shaxsiy" ? "Xaridor o‘zi kiyadi. Qayta sotish uchun emas." : LICENSE_RULE[license];
}

export const JOB_TYPE_LABEL: Record<JobType, string> = {
  doimiy: "Doimiy ish",
  amaliyot: "Amaliyot",
  "yarim-stavka": "Yarim stavka",
  masofaviy: "Masofaviy",
};

export const COMPANY_KIND_LABEL: Record<CompanyKind, string> = {
  fabrika: "Tikuv fabrikasi",
  brend: "Brend",
  dokon: "Onlayn do‘kon",
  shaxsiy: "Shaxsiy mijoz",
  teatr: "Teatr, kino",
};

export const CATEGORIES = [
  "Ayollar ko‘ylagi",
  "Ustki kiyim",
  "Erkaklar ko‘ylagi",
  "Bolalar kiyimi",
  "Trikotaj",
  "Milliy libos",
  "To‘y libosi",
  "Kapsula kolleksiya",
  "Print va naqsh",
  "Stilistika",
] as const;
