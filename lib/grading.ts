// Grading: size chart + grade rules. Pure helpers (no React, no imports), shared by
// /grading and its unit checks (lib/grading.test.mjs runs this file directly in Node).
//
// Model: every point of measure (POM) has a value at the base size and a grade step,
// the difference between two neighbouring sizes of the chosen range. Grading is linear:
//   value(size) = base + (index(size) − index(base size)) × step
// Values are stored as full girths; the "½" view only changes what is shown and exported.

export type PomRow = {
  id: string;
  code: string;
  name: string;
  /** value at the base size, cm (full girth for girth rows) */
  base: number;
  /** grade step per neighbouring size, cm */
  step: number;
  /** tolerance ±, cm */
  tol: number;
  /** body girth (aylana): shown as a half measure when the "½" view is on */
  girth?: boolean;
  /** custom row whose step and tolerance still follow its name (guessRule) until edited by hand */
  auto?: boolean;
};

/* ---------------- size ranges ---------------- */

export type SizeSystemId = "letter" | "numeric" | "kids";

export const SIZE_SYSTEMS: Record<SizeSystemId, { label: string; hint: string; sizes: readonly string[]; base: string }> = {
  letter: { label: "Harfli", hint: "XS–3XL", sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL"], base: "M" },
  numeric: { label: "Raqamli", hint: "40–56 (RU/UZ)", sizes: ["40", "42", "44", "46", "48", "50", "52", "54", "56"], base: "46" },
  kids: { label: "Bolalar", hint: "bo‘y 86–128 sm", sizes: ["86", "92", "98", "104", "110", "116", "122", "128"], base: "104" },
};

export const SIZE_SYSTEM_IDS = Object.keys(SIZE_SYSTEMS) as SizeSystemId[];

/* ---------------- garment presets ----------------
 * Typical starting grade rules used in Uzbek and CIS garment factories (cm).
 * They are a starting point only: the factory confirms them against its own blocks
 * (bazaviy andoza) and fabric before cutting.
 *
 * Adult girths grade 4 cm per size (one RU/UZ number = 2 cm of half chest), so ½ view = 2 cm.
 * Lengths ≈ 1 cm, shoulder ≈ 1 cm, sleeve 0.5–1 cm, men's collar 1 cm, trims (bands, cuffs) 0.
 * Kids sizes go by height in 6 cm steps; their girths grow ~2 cm and limbs 2–4 cm per size.
 *
 * Columns: code · name · base value at the preset's base size · step · tolerance ± · girth
 */
type Rule = readonly [code: string, name: string, base: number, step: number, tol: number, girth?: "aylana"];

export type PresetId = "ayollar-koylak" | "erkaklar-koylak" | "shim" | "palto" | "futbolka" | "bolalar";

export const PRESETS: Record<PresetId, { label: string; system: SizeSystemId; half?: boolean; rules: readonly Rule[] }> = {
  "ayollar-koylak": {
    label: "Ayollar ko‘ylagi",
    system: "letter",
    rules: [
      // code  name                                   base   step  tol   girth
      ["A", "Uzunlik (yelka cho‘qqisidan)",            100,   1,    1],
      ["B", "Ko‘krak aylanasi",                        92,    4,    2,    "aylana"],
      ["C", "Bel aylanasi",                            76,    4,    2,    "aylana"],
      ["D", "Son aylanasi",                            100,   4,    2,    "aylana"],
      ["E", "Etak aylanasi",                           140,   4,    2,    "aylana"],
      ["F", "Yelka kengligi",                          38,    1,    0.5],
      ["G", "Yeng uzunligi",                           60,    0.5,  1],
      ["H", "Yeng og‘zi aylanasi",                     24,    1,    0.5,  "aylana"],
      ["I", "O‘miz chuqurligi",                        21,    0.5,  0.5],
      ["J", "Bo‘yin o‘mizi kengligi",                  17,    0.5,  0.5],
    ],
  },
  "erkaklar-koylak": {
    label: "Erkaklar ko‘ylagi",
    system: "letter",
    rules: [
      ["A", "Orqa uzunligi (yelka cho‘qqisidan)",      76,    1,    1],
      ["B", "Ko‘krak aylanasi",                        108,   4,    2,    "aylana"],
      ["C", "Bel aylanasi",                            100,   4,    2,    "aylana"],
      ["D", "Etak aylanasi",                           106,   4,    2,    "aylana"],
      ["E", "Yelka kengligi",                          46,    1,    0.5],
      ["F", "Yeng uzunligi",                           64,    1,    1],
      ["G", "Yoqa uzunligi",                           40,    1,    0.5],
      ["H", "Manjet uzunligi",                         24,    0.5,  0.5],
      ["I", "Yoqa stoykasi balandligi",                3.5,   0,    0.2],
    ],
  },
  shim: {
    label: "Shim",
    system: "letter",
    rules: [
      ["A", "Bel aylanasi",                            80,    4,    2,    "aylana"],
      ["B", "Son aylanasi",                            102,   4,    2,    "aylana"],
      ["C", "Son yuqorisi aylanasi",                   62,    2,    1,    "aylana"],
      ["D", "Tizza aylanasi",                          46,    1,    1,    "aylana"],
      ["E", "Pocha aylanasi",                          40,    1,    0.5,  "aylana"],
      ["F", "Yon uzunligi",                            104,   1,    1],
      ["G", "Ichki chok uzunligi",                     80,    1,    1],
      ["H", "Old o‘tirish balandligi",                 26,    0.5,  0.5],
      ["I", "Orqa o‘tirish balandligi",                36,    0.7,  0.5],
      ["J", "Kamar balandligi",                        4,     0,    0.2],
    ],
  },
  palto: {
    label: "Palto / kurtka",
    system: "letter",
    rules: [
      ["A", "Orqa uzunligi (yelka cho‘qqisidan)",      90,    1,    1],
      ["B", "Ko‘krak aylanasi",                        112,   4,    2,    "aylana"],
      ["C", "Bel aylanasi",                            104,   4,    2,    "aylana"],
      ["D", "Etak aylanasi",                           120,   4,    2,    "aylana"],
      ["E", "Yelka kengligi",                          44,    1,    0.5],
      ["F", "Yeng uzunligi",                           63,    1,    1],
      ["G", "Bilak usti aylanasi",                     40,    1.5,  1,    "aylana"],
      ["H", "Yeng og‘zi aylanasi",                     30,    1,    0.5,  "aylana"],
      ["I", "Yoqa uzunligi",                           46,    1,    0.5],
    ],
  },
  futbolka: {
    label: "Futbolka / trikotaj",
    system: "letter",
    // knitwear specs are usually read flat (½), so this preset opens in the ½ view
    half: true,
    rules: [
      ["A", "Uzunlik (yelka cho‘qqisidan)",            70,    2,    1],
      ["B", "Ko‘krak aylanasi",                        104,   4,    2,    "aylana"],
      ["C", "Etak aylanasi",                           100,   4,    2,    "aylana"],
      ["D", "Yelka kengligi",                          44,    1,    0.5],
      ["E", "Yeng uzunligi",                           20,    0.5,  0.5],
      ["F", "Yeng og‘zi aylanasi",                     34,    1,    1,    "aylana"],
      ["G", "Bo‘yin o‘mizi kengligi",                  18,    0.5,  0.5],
      ["H", "Old bo‘yin chuqurligi",                   9,     0.5,  0.3],
      ["I", "Yoqa (rezinka) balandligi",               2,     0,    0.2],
    ],
  },
  bolalar: {
    label: "Bolalar kiyimi",
    system: "kids",
    // base column = 104 cm height; top and trouser points in one set
    rules: [
      ["A", "Uzunlik (yelka cho‘qqisidan)",            42,    2,    1],
      ["B", "Ko‘krak aylanasi",                        64,    2,    1,    "aylana"],
      ["C", "Bel aylanasi",                            60,    1,    1,    "aylana"],
      ["D", "Son aylanasi",                            66,    2,    1,    "aylana"],
      ["E", "Yelka kengligi",                          26,    0.8,  0.5],
      ["F", "Yeng uzunligi",                           36,    2,    0.5],
      ["G", "Bo‘yin o‘mizi kengligi",                  14,    0.5,  0.3],
      ["H", "Shim: ichki chok uzunligi",               40,    4,    1],
    ],
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];
export const DEFAULT_PRESET: PresetId = "ayollar-koylak";

export function isPresetId(v: unknown): v is PresetId {
  return typeof v === "string" && Object.hasOwn(PRESETS, v);
}

export function presetRows(id: PresetId): PomRow[] {
  return PRESETS[id].rules.map(([code, name, base, step, tol, girth]) => ({
    id: `${id}-${code}`,
    code,
    name,
    base,
    step,
    tol,
    ...(girth ? { girth: true } : {}),
  }));
}

/* ---------------- numbers ---------------- */

/** Round to 0.01 cm (avoids 0.1 + 0.2 noise). */
export function round2(n: number): number {
  return Math.round(n * 100) / 100 + 0;
}

/** 92 → "92", 46.5 → "46,5", 0.25 → "0,25" (Uzbek decimal comma). */
export function fmtCm(n: number): string {
  return String(round2(n)).replace(".", ",");
}

/** "46,5" / "46.5" / " 46 " → number; "", "abc", negatives and > 999 → null. */
export function parseCm(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{0,2})?$|^\.\d{1,2}$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 999 ? round2(n) : null;
}

/* ---------------- grading ---------------- */

/** Displayed share of the stored value: ½ for girth rows in the half view. */
export function factor(row: Pick<PomRow, "girth">, half: boolean): number {
  return half && row.girth ? 0.5 : 1;
}

/** Value of one row at `offset` sizes from the base (negative = smaller), in the current view. */
export function gradeValue(row: Pick<PomRow, "base" | "step" | "girth">, offset: number, half = false): number {
  return round2((row.base + offset * row.step) * factor(row, half));
}

export type GradeGrid = {
  sizes: string[];
  baseIndex: number;
  rows: Array<{ row: PomRow; values: number[]; step: number; tol: number }>;
};

/**
 * Computed size chart: rows = POM, columns = sizes of `range`.
 * `baseSize` must be one of `range` (falls back to the middle size).
 */
export function gradeGrid(rows: readonly PomRow[], range: readonly string[], baseSize: string, half = false): GradeGrid {
  const found = range.indexOf(baseSize);
  const baseIndex = found >= 0 ? found : Math.floor((range.length - 1) / 2);
  return {
    sizes: [...range],
    baseIndex,
    rows: rows.map((row) => {
      const k = factor(row, half);
      return {
        row,
        values: range.map((_, i) => gradeValue(row, i - baseIndex, half)),
        step: round2(row.step * k),
        tol: round2(row.tol * k),
      };
    }),
  };
}

/**
 * Move the editable base column by `offset` sizes without changing the chart:
 * each base value becomes the value the row already had at the new base size.
 */
export function rebase(rows: readonly PomRow[], offset: number): PomRow[] {
  return rows.map((r) => ({ ...r, base: round2(r.base + offset * r.step) }));
}

/** Sizes from `from` to `to` (inclusive) of a system; swapped if reversed, unknown ends = whole range. */
export function sizeRange(system: SizeSystemId, from: string, to: string): string[] {
  const all = SIZE_SYSTEMS[system].sizes;
  let a = all.indexOf(from);
  let b = all.indexOf(to);
  if (a < 0) a = 0;
  if (b < 0) b = all.length - 1;
  if (a > b) [a, b] = [b, a];
  return all.slice(a, b + 1);
}

/* ---------------- export ---------------- */

export function rowLabel(row: Pick<PomRow, "name" | "girth">, half: boolean): string {
  return half && row.girth ? `${row.name} (½)` : row.name;
}

function table(grid: GradeGrid, half: boolean): string[][] {
  const head = ["Kod", "O‘lchov nuqtasi (POM), sm", "Dopusk ±", ...grid.sizes, "Qadam"];
  const body = grid.rows.map(({ row, values, step, tol }) => [row.code, rowLabel(row, half), fmtCm(tol), ...values.map(fmtCm), fmtCm(step)]);
  return [head, ...body];
}

/**
 * CSV for Excel: UTF-8 with BOM (so o‘, g‘ open correctly), ";" separator and decimal comma,
 * which is what Excel expects on Uzbek and Russian Windows locales. CRLF line ends.
 */
export function toCsv(grid: GradeGrid, half = false): string {
  const cell = (s: string) => (/[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return "﻿" + table(grid, half).map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

/** Tab-separated copy for pasting into a tech pack sheet (Excel, Google Sheets, CLO, Gerber notes). */
export function toTsv(grid: GradeGrid, half = false): string {
  const cell = (s: string) => s.replace(/[\t\r\n]+/g, " ");
  return table(grid, half).map((r) => r.map(cell).join("\t")).join("\n");
}

/** "Ayollar ko‘ylagi" → "ayollar-koylagi" (for file names). */
export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[‘’ʻʼ'`]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "grading"
  );
}

/* ---------------- custom rows and AI prefill ---------------- */

/** First free code: A…Z, then AA, AB… */
export function nextCode(rows: readonly Pick<PomRow, "code">[]): string {
  const used = new Set(rows.map((r) => r.code.trim().toUpperCase()));
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const a of ["", ...letters]) for (const b of letters) if (!used.has(a + b)) return a + b;
  return String(rows.length + 1);
}

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʻʼ`]/g, "'");

/**
 * Default rule for a POM known only by name (AI tech pack rows):
 * yelka → 1, yeng → 1 (checked first: "yelka kengligi" is not a body width),
 * aylana or ko‘krak/bel/son → 4 cm full girth (2 in ½), kenglik/eni → 2 (already a flat half),
 * uzunlik and anything else → 1.
 */
export function guessRule(name: string): { step: number; tol: number; girth: boolean } {
  const n = norm(name);
  if (/yelka/.test(n)) return { step: 1, tol: 0.5, girth: false };
  if (/yeng/.test(n)) return { step: 1, tol: 0.5, girth: false };
  if (/aylana/.test(n)) return { step: 4, tol: 2, girth: true };
  if (/kenglig|kenglik|\beni\b/.test(n)) return { step: 2, tol: 1, girth: false };
  if (/ko'krak|\bbel\b|\bson\b|bo'ksa/.test(n)) return { step: 4, tol: 2, girth: true };
  return { step: 1, tol: 1, girth: false };
}

/** sessionStorage key the AI studio fills with [{ code, name, m }] (cm at base M) before opening /grading. */
export const AI_POM_KEY = "andoza:grading:pom";

/** Rows from the AI tech pack JSON; null when the payload is missing or has no usable row. */
export function rowsFromAi(raw: string | null | undefined): PomRow[] | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const rows: PomRow[] = [];
  for (const item of data.slice(0, 60)) {
    if (!item || typeof item !== "object") continue;
    const { code, name, m } = item as { code?: unknown; name?: unknown; m?: unknown };
    const title = typeof name === "string" ? name.trim().slice(0, 80) : "";
    const base = typeof m === "number" ? m : typeof m === "string" ? parseCm(m) : null;
    if (!title || base === null || !Number.isFinite(base) || base < 0 || base > 999) continue;
    const rule = guessRule(title);
    const given = typeof code === "string" || typeof code === "number" ? String(code).trim().slice(0, 6) : "";
    rows.push({
      id: `ai-${rows.length}`,
      code: given || nextCode(rows),
      name: title,
      base: round2(base),
      step: rule.step,
      tol: rule.tol,
      ...(rule.girth ? { girth: true } : {}),
    });
  }
  return rows.length ? rows : null;
}
