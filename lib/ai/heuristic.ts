import type { Skill, Style } from "../types";
import { STYLE_LABEL } from "../labels";
import { dateUz, somRange } from "../format";
import type { BriefDraft, BriefQuestion, DraftField, Evidence, ParsedBrief } from "./types";
import { addDaysIso, estimateBudget, formatQty, isoDate, lastDayOf, nextSeason, pickCover, todayIso } from "./draft";

// Rule-based Uzbek (Latin) brief parser. Runs offline in the browser, in ~1 ms.
// Pure function: no I/O, no API key.
//
// "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin."
//   → Ayollar ko‘ylagi · SS27 · 100% paxta, poplin · 500 dona · S–XL · 2027-05-31
//     [3 eskiz, Tech pack, Grading, 1 namuna] · [tech-pack, grading] · [minimalizm]

/** Apostrophe variants → ASCII ', lower case. Keeps string length so indices map back. */
export function normalizeUz(s: string): string {
  return s.replace(/[ʻʼ‘’`´]/g, "'").toLowerCase();
}

type Hit = { index: number; text: string; m: RegExpExecArray };

class Reader {
  readonly raw: string;
  readonly norm: string;
  readonly mapIdx: boolean;
  constructor(raw: string) {
    this.raw = raw;
    this.norm = normalizeUz(raw);
    this.mapIdx = this.norm.length === raw.length;
  }
  find(re: RegExp): Hit | null {
    const r = new RegExp(re.source, re.flags.replace("g", ""));
    const m = r.exec(this.norm);
    return m ? { index: m.index, text: m[0], m } : null;
  }
  all(re: RegExp): Hit[] {
    const r = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
    const out: Hit[] = [];
    let m: RegExpExecArray | null;
    while ((m = r.exec(this.norm))) {
      out.push({ index: m.index, text: m[0], m });
      if (m[0].length === 0) r.lastIndex++;
    }
    return out;
  }
  has(re: RegExp): boolean {
    return this.find(re) !== null;
  }
  /** Original-cased quote for a hit. */
  quote(h: Hit): { quote: string; start: number } {
    return this.mapIdx
      ? { quote: this.raw.slice(h.index, h.index + h.text.length).trim(), start: h.index }
      : { quote: h.text.trim(), start: -1 };
  }
}

/* ---------------- vocabulary ---------------- */

const W = "[a-z']*"; // rest of an Uzbek word (suffixes, after normalizeUz)

// "to'y" (wedding) with its inflections: to'yimga, to'yimiz, to'yda, to'yga, to'yi, to'ylarga, to'yxonada…
// Spelled-out suffix chains only, so the verb "to'y-" (to'yib, to'ydi, to'yingan) never matches.
const TOY_WORD = "\\bto'y(?:xona|ona)?(?:lar)?(?:imiz|ingiz|im|ing|i|si|lari)?(?:ga|da|dan|ni|ning|gacha|dagi|lik|bop)?\\b";

const CATEGORY_RULES: { cat: string; re: RegExp }[] = [
  { cat: "To‘y libosi", re: new RegExp(`\\bto'y\\s+libos${W}|\\bkelinlik${W}|${TOY_WORD}`) },
  { cat: "Stilistika", re: new RegExp(`\\blookbook${W}|\\bstilist${W}|\\bsyomka${W}|\\bfotosessiya${W}|\\bphotoshoot`) },
  { cat: "Kapsula kolleksiya", re: new RegExp(`\\bkapsula${W}|\\bkolleksiya${W}|\\bcollection\\b|\\bdrop\\b`) },
  {
    cat: "Bolalar kiyimi",
    re: new RegExp(`\\bbolalar\\s+trikotaj${W}(?:\\s+to'plam${W})?|\\bbolalar${W}(?:\\s+kiyim${W})?|\\bbola\\b|\\bchaqaloq${W}|\\bmaktab\\s+forma${W}|\\bo'smir${W}`),
  },
  {
    cat: "Ustki kiyim",
    re: new RegExp(`\\bustki\\s+kiyim${W}|\\bpalto${W}|\\bkurtka${W}|\\btrench${W}|\\bplash${W}|\\bparka${W}|\\bbomber${W}|\\bhudi${W}|\\bxudi${W}|\\bpuxovik${W}`),
  },
  { cat: "Trikotaj", re: new RegExp(`\\btrikotaj${W}|\\bsviter${W}|\\bkardigan${W}|\\bjemper${W}|\\bto'qilgan${W}|\\bvodolazka${W}|\\bknit${W}`) },
  {
    cat: "Erkaklar ko‘ylagi",
    re: new RegExp(`\\berkak${W}\\s+(?:uchun\\s+)?(?:[a-z']+\\s+)?ko'yla${W}|\\bko'yla${W}\\s+erkak${W}|\\berkak${W}\\s+(?:uchun\\s+)?(?:[a-z']+\\s+)?(?:kostyum|shim)${W}`),
  },
  {
    cat: "Milliy libos",
    re: new RegExp(`\\bmilliy\\s+libos${W}|\\bchopon${W}|\\bdo'ppi${W}|\\bkamzul${W}|\\blozim${W}|\\b(?:atlas|adras)${W}\\s+(?:ko'yla|libos)${W}`),
  },
  {
    cat: "Ayollar ko‘ylagi",
    re: new RegExp(`\\b(?:ayol|qiz)${W}\\s+(?:uchun\\s+)?(?:[a-z']+\\s+)?ko'yla${W}|\\bko'yla${W}|\\blibos${W}|\\bsarafan${W}|\\bplat'?ye${W}`),
  },
  { cat: "Print va naqsh", re: new RegExp(`\\bprint${W}|\\bnaqsh${W}|\\bornament${W}`) },
  { cat: "Milliy libos", re: new RegExp(`\\b(?:atlas|adras)${W}`) },
];

const FABRIC_RULES: { key: string; label: string; re: RegExp }[] = [
  { key: "paxta", label: "Paxta", re: new RegExp(`\\bpaxta${W}|\\bcotton\\b|\\bpoplin${W}|\\bxlopok${W}|\\bbatist${W}`) },
  { key: "shoyi", label: "Shoyi", re: new RegExp(`\\bshoyi${W}|\\bipak${W}|\\bsilk\\b`) },
  { key: "jun", label: "Jun", re: new RegExp(`\\bjun(?:dan|li|\\b)|\\bkashemir${W}|\\bwool\\b`) },
  { key: "zigir", label: "Zig‘ir", re: new RegExp(`\\bzig'ir${W}|\\blinen\\b|\\blen\\b`) },
  { key: "denim", label: "Denim", re: new RegExp(`\\bdenim${W}|\\bjins${W}`) },
  { key: "trikotaj", label: "Trikotaj", re: new RegExp(`\\btrikotaj${W}|\\bkulirka${W}|\\bribana${W}`) },
  { key: "futer", label: "Futer", re: new RegExp(`\\bfuter${W}`) },
  { key: "atlas", label: "Atlas", re: new RegExp(`\\batlas${W}`) },
  { key: "adras", label: "Adras", re: new RegExp(`\\badras${W}`) },
  { key: "baxmal", label: "Baxmal", re: new RegExp(`\\bbaxmal${W}|\\bbarxat${W}|\\bvelvet\\b`) },
  { key: "shifon", label: "Shifon", re: new RegExp(`\\bshifon${W}|\\bchiffon\\b`) },
  { key: "viskoza", label: "Viskoza", re: new RegExp(`\\bviskoza${W}`) },
  { key: "charm", label: "Charm", re: new RegExp(`\\bcharm${W}|\\bteri\\b`) },
];

const SEASON_RULES: { re: RegExp; code: "SS" | "AW"; adj: string }[] = [
  { re: /\byoz(?:gi|da|ga|ning)?\b/, code: "SS", adj: "Yozgi" },
  { re: new RegExp(`\\bbahor(?:gi|da|ga|ning)?\\b|\\bnavro'z${W}`), code: "SS", adj: "Bahorgi" },
  { re: /\bkuz(?:gi|da|ga|ning)?\b/, code: "AW", adj: "Kuzgi" },
  { re: /\bqish(?:ki|da|ga|ning)?\b/, code: "AW", adj: "Qishki" },
];

const STYLE_RULES: { style: Style; re: RegExp }[] = [
  { style: "minimalizm", re: new RegExp(`\\bminimal${W}|\\bsodda${W}|\\boddiy${W}|\\bbazaviy${W}|\\bbasic${W}|\\btoza\\s+chiziq${W}`) },
  { style: "milliy", re: new RegExp(`\\bmilliy${W}|\\batlas${W}|\\badras${W}|\\bnaqsh${W}|\\bzardo'z${W}|\\bsuzana${W}|\\bikat${W}|\\ban'anaviy${W}|\\bnavro'z${W}`) },
  { style: "sport", re: new RegExp(`\\bsport${W}|\\baktiv\\s+hayot${W}|\\bathleisure`) },
  { style: "klassika", re: new RegExp(`\\bklassik${W}|\\bofis${W}|\\brasmiy${W}|\\bbiznes${W}`) },
  { style: "romantik", re: new RegExp(`\\bromantik${W}|\\bnafis${W}|\\bgulli${W}|\\bfeminin${W}|\\bnavro'z${W}`) },
  { style: "streetwear", re: new RegExp(`\\bstreet${W}|\\boversize${W}|\\bko'cha\\s+uslub${W}|\\bhudi${W}|\\bxudi${W}`) },
  { style: "avangard", re: new RegExp(`\\bavangard${W}|\\beksperiment${W}|\\bg'ayrioddiy${W}|\\bkonseptual${W}`) },
];

const DEFAULT_STYLES: Record<string, Style[]> = {
  "Ayollar ko‘ylagi": ["minimalizm"],
  "Erkaklar ko‘ylagi": ["klassika", "minimalizm"],
  "Bolalar kiyimi": ["sport", "minimalizm"],
  "Ustki kiyim": ["minimalizm", "klassika"],
  Trikotaj: ["minimalizm"],
  "Milliy libos": ["milliy"],
  "To‘y libosi": ["milliy", "klassika"],
  "Kapsula kolleksiya": ["minimalizm"],
  "Print va naqsh": ["milliy"],
  Stilistika: ["romantik", "klassika"],
};

const GARMENT_NOUNS = ["palto", "kurtka", "trench", "plash", "parka", "bomber", "hudi", "sviter", "kardigan", "jemper", "chopon", "kamzul"];
const PRODUCTION_CATS = ["Ayollar ko‘ylagi", "Erkaklar ko‘ylagi", "Bolalar kiyimi", "Ustki kiyim", "Trikotaj"];
const SKILL_ORDER: Skill[] = ["trikotaj", "kashta", "print-dizayn", "stilistika", "eskiz", "tech-pack", "andoza-dxf", "grading", "clo-3d", "illustrator", "gerber"];

const MONTHS: { stem: string; n: number }[] = [
  { stem: "yanvar", n: 1 },
  { stem: "fevral", n: 2 },
  { stem: "mart", n: 3 },
  { stem: "aprel", n: 4 },
  { stem: "may", n: 5 },
  { stem: "iyun", n: 6 },
  { stem: "iyul", n: 7 },
  { stem: "avgust", n: 8 },
  { stem: "sent(?:a|ya)br", n: 9 },
  { stem: "okt(?:a|ya)br", n: 10 },
  { stem: "noyabr", n: 11 },
  { stem: "dekabr", n: 12 },
];

const NUMBER_WORDS: Record<string, number> = { bir: 1, ikki: 2, uch: 3, "to'rt": 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, "to'qqiz": 9, "o'n": 10 };

const ADULT = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
const KIDS = [80, 86, 92, 98, 104, 110, 116, 122, 128, 134, 140, 146, 152, 158, 164];

/* ---------------- detectors ---------------- */

function toInt(s: string): number {
  return Number(s.replace(/[\s .,]/g, "")) || 0;
}

function detectQuantity(r: Reader): { qty: number; hit: Hit } | null {
  const re = /(\d{1,3}(?:[  .,]\d{3})+|\d+)\s*(ming\s+)?(dona|ta\b|pcs\b|shtuk[a-z]*|partiya)/g;
  for (const h of r.all(re)) {
    const unit = h.m[3]!;
    const after = r.norm.slice(h.index + h.text.length);
    if (unit === "ta" && /^\s*(obraz|look|model|eskiz|rang|xil|o'lcham|variant|print|kishi|kun|hafta|oy|namuna|ish)/.test(after)) continue;
    const qty = toInt(h.m[1]!) * (h.m[2] ? 1000 : 1);
    if (qty >= 1 && qty <= 1_000_000) return { qty, hit: h };
  }
  return null;
}

function detectCount(r: Reader, noun: string): number | undefined {
  const h = r.find(new RegExp(`(\\d+)\\s*-?\\s*(?:ta\\s+)?(?:${noun})`));
  const n = h ? Number(h.m[1]) : NaN;
  return Number.isFinite(n) && n > 0 && n < 100 ? n : undefined;
}

function detectDeadline(r: Reader, now: Date): { iso: string; hit: Hit } | null {
  const months = MONTHS.map((m) => m.stem).join("|");
  const re = new RegExp(
    `(?:(\\d{1,2})\\s*-?\\s*)?\\b(${months})(gacha|ga|da|ning|ni|dan|oyi${W})?\\b(?:\\s+(20\\d{2}))?(?:\\s+(?:oyi${W}\\s+)?(oxir${W}|bosh${W}|o'rta${W}))?`,
  );
  const h = r.find(re);
  const today = todayIso(now);
  if (h) {
    const [, dayS, stem, suffix, yearS, mod] = h.m;
    const month = MONTHS.find((m) => new RegExp(`^(?:${m.stem})$`).test(stem!))!.n;
    // "mayda" usually means "small", not "in May"
    if (stem === "may" && suffix === "da" && !dayS && !mod) return null;
    let year = yearS ? Number(yearS) : now.getFullYear();
    const dayFor = (y: number) => {
      if (dayS) return Math.min(Number(dayS), lastDayOf(y, month));
      if (mod?.startsWith("oxir")) return lastDayOf(y, month);
      if (mod?.startsWith("bosh")) return 10;
      if (mod?.startsWith("o'rta")) return 15;
      if (suffix === "gacha") return 1;
      return lastDayOf(y, month);
    };
    let iso = isoDate(year, month, dayFor(year));
    if (!yearS && iso <= today) {
      year += 1;
      iso = isoDate(year, month, dayFor(year));
    }
    return { iso, hit: h };
  }
  const nums = Object.keys(NUMBER_WORDS).join("|");
  const rel = r.find(new RegExp(`\\b(\\d+|${nums})\\s*(kun|hafta|oy)(?:${W})?\\s*(?:ichida|davomida|gacha|da)?`));
  if (rel) {
    const n = /^\d+$/.test(rel.m[1]!) ? Number(rel.m[1]) : NUMBER_WORDS[rel.m[1]!] ?? 0;
    const unit = rel.m[2];
    const days = unit === "kun" ? n : unit === "hafta" ? n * 7 : n * 30;
    if (n > 0 && days <= 730) return { iso: addDaysIso(now, days), hit: rel };
  }
  return null;
}

function detectBudget(r: Reader): { from: number; to: number; hit: Hit } | null {
  const mln = r.find(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|dan)\s*(\d+(?:[.,]\d+)?))?\s*(?:mln|million|mil\b)[a-z.]*/);
  const toNum = (s: string) => Number(s.replace(",", "."));
  let from = 0;
  let to = 0;
  let hit: Hit | null = null;
  if (mln) {
    const a = toNum(mln.m[1]!) * 1_000_000;
    const b = mln.m[2] ? toNum(mln.m[2]) * 1_000_000 : a;
    from = Math.min(a, b);
    to = Math.max(a, b);
    hit = mln;
  } else {
    const thousand = r.find(/(\d+(?:[  ]\d{3})*)\s*ming\s*(?:so'm|sum)/);
    const plain = r.find(/(\d{1,3}(?:[  .,]\d{3}){2,}|\d{7,})\s*(?:so'm|sum)/);
    if (thousand) {
      from = to = toInt(thousand.m[1]!) * 1000;
      hit = thousand;
    } else if (plain) {
      from = to = toInt(plain.m[1]!);
      hit = plain;
    }
  }
  if (!hit || to < 100_000 || to > 5_000_000_000) return null;
  const after = r.norm.slice(hit.index + hit.text.length);
  if (from === to && /^\s*(gacha|dan\s+oshmasin|maksimum)/.test(after)) from = Math.max(500_000, Math.round((to * 0.75) / 500_000) * 500_000);
  return { from, to, hit };
}

function detectSizes(r: Reader): { sizes: string[]; hit: Hit } | null {
  const letter = r.find(/\b(3xl|xxxl|xxl|xl|xxs|xs|s|m|l)\s*(?:-|–|—|dan|\.\.\.?)\s*(3xl|xxxl|xxl|xl|xs|s|m|l)\b(?:\s*gacha)?/);
  if (letter) {
    const norm = (s: string) => (s === "xxxl" ? "3XL" : s.toUpperCase());
    const a = ADULT.indexOf(norm(letter.m[1]!));
    const b = ADULT.indexOf(norm(letter.m[2]!));
    if (a >= 0 && b > a) return { sizes: ADULT.slice(a, b + 1), hit: letter };
  }
  const numeric =
    r.find(new RegExp(`(?:o'lcham${W}|razmer${W}|size)\\s*:?\\s*(\\d{2,3})\\s*(?:-|–|—|dan)\\s*(\\d{2,3})`)) ??
    r.find(new RegExp(`(\\d{2,3})\\s*(?:-|–|—|dan)\\s*(\\d{2,3})(?:\\s*gacha)?\\s*(?:o'lcham|razmer)`));
  if (numeric) {
    const a = Number(numeric.m[1]);
    const b = Number(numeric.m[2]);
    if (a >= 38 && b <= 62 && b > a) {
      const out: string[] = [];
      for (let x = a + (a % 2); x <= b; x += 2) out.push(String(x));
      if (out.length) return { sizes: out, hit: numeric };
    }
    if (a >= 74 && b <= 170 && b > a) {
      const out = KIDS.filter((x) => x >= a && x <= b).map(String);
      if (out.length) return { sizes: out, hit: numeric };
    }
  }
  const individual = r.find(new RegExp(`\\bindividual${W}|o'lchov\\s+bo'yicha|buyurtmachi\\s+o'lcham${W}`));
  if (individual) return { sizes: ["Individual"], hit: individual };
  return null;
}

function defaultSizes(category: string, qty: number): string[] {
  if (category === "Bolalar kiyimi") return ["92", "98", "104", "110", "116"];
  if (category === "Stilistika" || category === "Print va naqsh") return [];
  if (category === "To‘y libosi" && qty > 0 && qty <= 50) return ["Individual"];
  if (category === "Kapsula kolleksiya") return ["XS", "S", "M", "L"];
  return ["S", "M", "L", "XL"];
}

function detectSampleBy(r: Reader): { v: "company" | "partner"; hit: Hit } | null {
  const company = r.find(
    new RegExp(`o'z\\s+sex${W}|\\bsexim${W}|\\bsehim${W}|o'zimiz\\s+tik${W}|o'zimizda\\s+tik${W}|fabrikamiz${W}|o'z\\s+fabrika${W}|namunani\\s+o'zimiz${W}`),
  );
  if (company) return { v: "company", hit: company };
  const partner = r.find(new RegExp(`hamkor\\s+sex${W}|namunani\\s+(?:siz|dizayner)${W}|tikib\\s+ber${W}|sex${W}\\s+yo'q`));
  if (partner) return { v: "partner", hit: partner };
  return null;
}

function deliverablesFor(
  category: string,
  ctx: { looks?: number; eskiz?: number; namuna?: number; prints?: number; skills: Skill[]; hasPrint: boolean },
): string[] {
  const n = (d: number) => ctx.eskiz ?? d;
  const namuna = `${ctx.namuna ?? 1} namuna`;
  const grading = ctx.skills.includes("grading") ? ["Grading"] : [];
  let list: string[];
  switch (category) {
    case "Ayollar ko‘ylagi":
    case "Erkaklar ko‘ylagi":
      list = [`${n(3)} eskiz`, "Tech pack", ...grading, namuna];
      break;
    case "Ustki kiyim":
      list = [`${n(3)} eskiz`, "Tech pack", "Andoza (DXF)", ...grading, namuna];
      break;
    case "Bolalar kiyimi":
      list = [`${n(4)} eskiz`, "Tech pack", ...grading];
      break;
    case "Trikotaj":
      list = [`${n(3)} eskiz`, "Trikotaj texnik xaritasi", "Tech pack", namuna];
      break;
    case "Milliy libos":
      list = ["Moodboard", `${n(3)} eskiz`, "Tech pack", namuna];
      break;
    case "To‘y libosi":
      list = ["Moodboard", `${n(2)} eskiz`, ...(ctx.skills.includes("kashta") ? ["Kashta xaritasi"] : []), namuna];
      break;
    case "Kapsula kolleksiya":
      list = ["Moodboard", `${ctx.eskiz ?? ctx.looks ?? 6} eskiz`, ...(ctx.hasPrint ? ["Print fayllari"] : []), "Tech pack"];
      break;
    case "Print va naqsh":
      list = ["Moodboard", `${ctx.prints ?? 6} ta print`, "Rang variantlari", "Print fayllari"];
      break;
    case "Stilistika":
      list = [`${ctx.looks ?? 12} obraz`, "Syomka kuni stilistika"];
      break;
    default:
      list = [`${n(3)} eskiz`, "Tech pack", namuna];
  }
  if (ctx.skills.includes("tech-pack") && !list.includes("Tech pack")) list.push("Tech pack");
  if (ctx.skills.includes("andoza-dxf") && !list.includes("Andoza (DXF)")) list.push("Andoza (DXF)");
  if (ctx.skills.includes("clo-3d")) list.push("3D namuna (CLO)");
  return list;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------- main ---------------- */

export function parseBriefHeuristic(text: string, now: Date = new Date()): ParsedBrief {
  const t0 = Date.now();
  const r = new Reader(text);
  const fields: Partial<BriefDraft> = {};
  const filled: DraftField[] = [];
  const estimated: DraftField[] = [];
  const evidence: Evidence[] = [];
  const set = <K extends DraftField>(k: K, v: BriefDraft[K]) => {
    fields[k] = v;
    if (!filled.includes(k)) filled.push(k);
  };
  const cite = (field: DraftField, h: Hit, result: string) => {
    const { quote, start } = r.quote(h);
    if (quote && !evidence.some((e) => e.start === start && e.quote === quote)) evidence.push({ field, quote, start, result });
  };

  // category
  let category = "";
  for (const rule of CATEGORY_RULES) {
    const h = r.find(rule.re);
    if (h) {
      category = rule.cat;
      cite("category", h, category);
      break;
    }
  }
  if (category) set("category", category);

  // quantity
  const q = detectQuantity(r);
  const qty = q?.qty ?? 0;
  if (q) {
    set("quantity", qty);
    cite("quantity", q.hit, `${formatQty(qty)} dona`);
  }

  // a styling or print brief is one job, not a production run
  if (!q && (category === "Stilistika" || category === "Print va naqsh")) fields.quantity = 1;

  // fabric
  const fabricHits = FABRIC_RULES.map((f) => ({ f, h: r.find(f.re) }))
    .filter((x): x is { f: (typeof FABRIC_RULES)[number]; h: Hit } => x.h !== null)
    .sort((a, b) => a.h.index - b.h.index);
  if (fabricHits.length) {
    const keys = fabricHits.map((x) => x.f.key);
    let fabric: string;
    if (keys[0] === "paxta" && keys.length === 1) fabric = r.has(/batist/) ? "Paxta batist" : "100% paxta, poplin";
    else if (keys.includes("paxta") && (keys.includes("trikotaj") || category === "Trikotaj" || (category === "Bolalar kiyimi" && r.has(/trikotaj/))))
      fabric = "Paxta trikotaj";
    else fabric = fabricHits.slice(0, 2).map((x) => x.f.label).join(", ");
    set("fabric", fabric);
    cite("fabric", fabricHits[0]!.h, fabric);
  }

  // deadline
  const dl = detectDeadline(r, now);
  if (dl) {
    set("deadline", dl.iso);
    cite("deadline", dl.hit, dateUz(dl.iso));
  }

  // season: explicit code → season word → from deadline
  let seasonAdj = "";
  const code = r.find(/\b(ss|aw|fw)\s?'?(\d{2})\b/);
  if (code) {
    const season = `${code.m[1] === "ss" ? "SS" : "AW"}${code.m[2]}`;
    set("season", season);
    cite("season", code, season);
  }
  for (const s of SEASON_RULES) {
    const h = r.find(s.re);
    if (!h) continue;
    seasonAdj = s.adj;
    if (!fields.season) {
      const season = nextSeason(s.code, now);
      set("season", season);
      cite("season", h, `${season} · ${s.code === "SS" ? "bahor–yoz" : "kuz–qish"}`);
    }
    break;
  }
  if (!fields.season && fields.deadline) {
    const [y, m] = fields.deadline.split("-").map(Number) as [number, number];
    set("season", `${m <= 6 ? "SS" : "AW"}${String(y).slice(-2)}`);
  }

  // sizes
  const sz = detectSizes(r);
  if (sz) {
    set("sizes", sz.sizes);
    cite("sizes", sz.hit, sz.sizes.length > 1 ? `${sz.sizes[0]}–${sz.sizes[sz.sizes.length - 1]}` : sz.sizes[0]!);
  } else if (category) {
    set("sizes", defaultSizes(category, qty));
  }
  const sizes = fields.sizes ?? [];

  // skills
  const skills = new Set<Skill>();
  const hasPrint = r.has(new RegExp(`\\bprint${W}|\\bnaqsh${W}|\\batlas${W}|\\badras${W}|\\bornament${W}`));
  if (category === "Trikotaj" || r.has(new RegExp(`\\btrikotaj${W}|\\bsviter${W}|\\bkardigan${W}|\\bjemper${W}|\\bto'qi${W}`))) skills.add("trikotaj");
  if (r.has(new RegExp(`\\bkashta${W}|\\bzardo'z${W}|\\biroqi${W}|\\bembroider${W}`))) skills.add("kashta");
  if (category === "Print va naqsh" || hasPrint) skills.add("print-dizayn");
  if (category === "Stilistika" || r.has(new RegExp(`\\bstilist${W}|\\blookbook`))) skills.add("stilistika");
  if (["Kapsula kolleksiya", "Milliy libos", "To‘y libosi"].includes(category) || r.has(new RegExp(`\\beskiz${W}`))) skills.add("eskiz");
  const production = qty >= 50 && category !== "Stilistika" && category !== "Print va naqsh";
  if (production || r.has(new RegExp(`tech\\s*-?\\s*pack|\\btexpak${W}|\\btexnik\\s+(?:topshiriq|karta|paket)${W}`))) skills.add("tech-pack");
  if (r.has(new RegExp(`\\bandoza${W}|\\bdxf\\b|\\blekalo${W}|\\bkonstruk${W}`))) skills.add("andoza-dxf");
  const multiSize = sizes.length > 1 && !sizes.includes("Individual");
  if (r.has(new RegExp(`\\bgrading${W}|\\bgradatsiya${W}`)) || (PRODUCTION_CATS.includes(category) && multiSize && qty >= 50)) skills.add("grading");
  if (r.has(/\b3d\b|\bclo\b/)) skills.add("clo-3d");
  if (r.has(new RegExp(`\\billustrator${W}|\\bvektor${W}`))) skills.add("illustrator");
  if (r.has(new RegExp(`\\bgerber${W}`))) skills.add("gerber");
  const skillList = SKILL_ORDER.filter((s) => skills.has(s));
  if (skillList.length) set("skills", skillList);

  // styles
  const styles: Style[] = [];
  for (const rule of STYLE_RULES) {
    const h = r.find(rule.re);
    if (h && !styles.includes(rule.style)) {
      styles.push(rule.style);
      cite("styles", h, STYLE_LABEL[rule.style]);
    }
  }
  const styleList = (styles.length ? styles : DEFAULT_STYLES[category] ?? []).slice(0, 3);
  if (styleList.length) set("styles", styleList);

  // deliverables
  const looks = detectCount(r, "obraz|look|model");
  if (category) {
    set(
      "deliverables",
      deliverablesFor(category, {
        looks,
        eskiz: detectCount(r, "eskiz"),
        namuna: detectCount(r, "namuna"),
        prints: detectCount(r, "print|naqsh"),
        skills: skillList,
        hasPrint,
      }),
    );
  }

  // sample
  const sample = detectSampleBy(r);
  if (sample) {
    set("sampleBy", sample.v);
    cite("sampleBy", sample.hit, sample.v === "company" ? "O‘z sexida" : "ANDOZA hamkor sexi");
  }

  // design ownership (only when the company says so; the form defaults to the customer)
  const ipDesigner = r.find(new RegExp(`huquq${W}\\s+dizayner${W}|dizaynerda\\s+qol${W}|\\blitsenziya${W}`));
  const ipCustomer = r.find(new RegExp(`huquq${W}\\s+(?:biz|bizda|bizga|bizniki|buyurtmachi)${W}|to'liq\\s+huquq${W}|\\beksklyuziv${W}`));
  if (ipDesigner || ipCustomer) {
    const owner = ipDesigner ? "dizayner" : "buyurtmachi";
    set("ipOwner", owner);
    cite("ipOwner", (ipDesigner ?? ipCustomer)!, owner === "dizayner" ? "Dizaynerda qoladi" : "Buyurtmachiga o‘tadi");
  }

  // budget (stated, or a market estimate)
  const budget = detectBudget(r);
  const market = estimateBudget(category, fields.deliverables ?? [], qty);
  if (budget) {
    set("budgetFrom", budget.from);
    set("budgetTo", budget.to);
    cite("budgetTo", budget.hit, somRange(budget.from, budget.to));
  } else if (category) {
    fields.budgetFrom = market.from;
    fields.budgetTo = market.to;
    estimated.push("budgetFrom", "budgetTo");
  }

  // title + cover
  if (category) {
    const navruz = r.has(new RegExp(`\\bnavro'z${W}`));
    const motif = /Kapsula|Milliy|To‘y|Ayollar/.test(category) && r.has(new RegExp(`\\b(?:atlas|adras)${W}`)) ? "atlas naqshli" : "";
    let noun = lowerFirst(category);
    if (category === "Kapsula kolleksiya") noun = "kapsula";
    if (category === "Bolalar kiyimi" && skills.has("trikotaj")) noun = "trikotaj to‘plami";
    const lead = navruz ? "Navro‘z uchun" : category === "Bolalar kiyimi" ? "Bolalar" : seasonAdj;
    if (category === "Bolalar kiyimi" && noun === "bolalar kiyimi") noun = "kiyimi";
    if (["Ustki kiyim", "Trikotaj", "Milliy libos"].includes(category)) {
      const garment = GARMENT_NOUNS.find((g) => r.has(new RegExp(`\\b${g}`)));
      if (garment) noun = garment;
    }
    const head = upperFirst([lead, motif, noun].filter(Boolean).join(" "));
    const tail = qty > 1 ? ` · ${formatQty(qty)} dona` : looks ? ` · ${looks} obraz` : "";
    set("title", `${head}${tail}`);
    set("cover", pickCover(category, fields.fabric ?? ""));
  }

  // clarifying questions for what is missing (max 3)
  const questions: BriefQuestion[] = [];
  if (!category)
    questions.push({
      field: "category",
      text: "Qaysi turdagi kiyim kerak?",
      options: ["Ayollar ko‘ylagi", "Ustki kiyim", "Bolalar kiyimi", "Kapsula kolleksiya"].map((c) => ({ label: c, value: c })),
    });
  if (!q && category !== "Stilistika" && category !== "Print va naqsh")
    questions.push({
      field: "quantity",
      text: "Nechta dona tikiladi?",
      options: [100, 500, 1000, 2000].map((n) => ({ label: `${formatQty(n)} dona`, value: String(n) })),
    });
  if (!dl)
    questions.push({
      field: "deadline",
      text: "Qachongacha tayyor bo‘lishi kerak?",
      options: [30, 60, 90].map((d) => ({ label: `${d / 30} oyda`, value: addDaysIso(now, d) })),
    });
  if (!sample)
    questions.push({
      field: "sampleBy",
      text: "Namunani kim tikadi?",
      options: [
        { label: "O‘z sexim", value: "company" },
        { label: "ANDOZA hamkor sexi", value: "partner" },
      ],
    });
  if (!budget && category) {
    const lo = { from: Math.max(500_000, market.from - 2_000_000), to: market.from };
    const hi = { from: market.to, to: market.to + 4_000_000 };
    questions.push({
      field: "budget",
      text: `Byudjet ko‘rsatilmagan. Bozor bahosi ${somRange(market.from, market.to)} — qaysi biri sizga yaqin?`,
      options: [
        { label: somRange(lo.from, lo.to).replace(" so‘m", ""), value: `${lo.from}-${lo.to}` },
        { label: `${somRange(market.from, market.to).replace(" so‘m", "")} · bozor`, value: `${market.from}-${market.to}` },
        { label: somRange(hi.from, hi.to).replace(" so‘m", ""), value: `${hi.from}-${hi.to}` },
      ],
    });
  }

  evidence.sort((a, b) => a.start - b.start);
  return {
    fields,
    filled,
    estimated,
    questions: questions.slice(0, 3),
    evidence,
    source: "heuristic",
    ms: Date.now() - t0,
  };
}
