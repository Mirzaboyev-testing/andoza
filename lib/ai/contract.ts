import type { Skill, Style } from "../types";

// AI contract shared by the site (browser) and the AI proxy (Cloudflare Worker in
// ai-proxy/). Keep this file pure: relative imports only, `import type` only, no
// "@/…" aliases, no DOM or Node APIs — the Worker bundles it with esbuild.
//
// Flow: browser → POST {AI_URL}/v1/<route> → Worker (holds GEMINI_API_KEY, checks
// origin, size and rate limits) → Gemini generateContent with a JSON schema →
// validated JSON back to the browser. If the AI is unreachable the site falls
// back to the offline parser, so the demo never breaks.

export const AI_ROUTES = {
  health: "/v1/health",
  brief: "/v1/brief",
  techpack: "/v1/techpack",
} as const;

export type AiKind = "brief" | "techpack";

export const AI_LIMITS = {
  /** max characters of a brief sentence */
  textMax: 1200,
  /** max characters of the note attached to a sketch */
  noteMax: 400,
  /** max decoded image size the proxy accepts */
  imageMaxBytes: 1_500_000,
  /** the browser downsizes images to this longest side before sending */
  imageMaxSide: 1024,
  /** the browser gives up after this long */
  timeoutMs: 30_000,
} as const;

export const AI_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AiImageType = (typeof AI_IMAGE_TYPES)[number];

/* ---------------- errors ---------------- */

export type AiErrorCode =
  | "bad_request" // 400: missing / invalid fields
  | "too_large" // 413: text or image over AI_LIMITS
  | "forbidden_origin" // 403: request not from an allowed site
  | "rate_limited" // 429: per-IP limit hit, see retryAfter
  | "not_configured" // 503: no API key on the proxy (and no mock)
  | "upstream" // 502: Gemini returned an error or unusable output
  | "timeout"; // 504 / client abort

export interface AiError {
  ok: false;
  error: AiErrorCode;
  /** short Uzbek (Latin) message, safe to show to the user */
  message: string;
  /** seconds, for rate_limited */
  retryAfter?: number;
}

/** Returned with every successful answer, shown in the UI for transparency. */
export interface AiMeta {
  /** Gemini model id that answered, e.g. "gemini-…-flash-lite" */
  model: string;
  /** wall time of the model call in ms */
  ms: number;
  /** token usage reported by Gemini (usageMetadata), when present */
  usage?: { input: number; output: number };
  /** true when the proxy runs in AI_MOCK mode (local testing only) */
  mock?: boolean;
}

/* ---------------- 1. sentence → brief ---------------- */

export interface AiBriefRequest {
  /** what the customer typed, Uzbek / Russian / English */
  text: string;
  /** today's date YYYY-MM-DD (so "may oxirigacha" resolves to the right year) */
  today: string;
}

/** Field names the brief parser may fill (subset of BriefDraft in lib/ai/types.ts). */
export type AiBriefField =
  | "title"
  | "category"
  | "season"
  | "fabric"
  | "quantity"
  | "sizes"
  | "deadline"
  | "deliverables"
  | "budgetFrom"
  | "budgetTo"
  | "skills"
  | "styles"
  | "sampleBy";

export interface AiBriefFields {
  /** short brief title, e.g. "Yozgi ayollar ko‘ylagi · 500 dona" */
  title: string;
  /** one of CATEGORIES from lib/labels.ts, or "" when unclear */
  category: string;
  /** "SS27", "AW27" … or "" */
  season: string;
  fabric: string;
  /** pieces; 0 = not said */
  quantity: number;
  sizes: string[];
  /** YYYY-MM-DD or "" */
  deadline: string;
  deliverables: string[];
  /** so‘m; 0 = not said */
  budgetFrom: number;
  budgetTo: number;
  skills: Skill[];
  styles: Style[];
  /** who makes the sample; "" = not said */
  sampleBy: "company" | "partner" | "";
  /** fields the model inferred as a market estimate rather than read from the text */
  estimated: AiBriefField[];
  /** exact substrings of the text that produced a field */
  evidence: { field: AiBriefField; quote: string }[];
  /** up to 3 clarifying questions for the customer */
  questions: { field: AiBriefField | "budget"; text: string; options: { label: string; value: string }[] }[];
}

export interface AiBriefResponse extends AiMeta {
  ok: true;
  brief: AiBriefFields;
}

/* ---------------- 2. sketch / photo → tech pack draft ---------------- */

export interface AiTechpackRequest {
  /** base64 without the data: prefix */
  image: string;
  mime: AiImageType;
  /** optional context from the user, e.g. "500 dona, yozgi, paxta" */
  note?: string;
}

export interface TechPack {
  /** false when the picture is not a garment / sketch; then the rest may be empty */
  isGarment: boolean;
  /** 0–1, how sure the model is */
  confidence: number;
  /** e.g. "Ayollar ko‘ylagi, midi, puf yengli" */
  garment: string;
  /** one of CATEGORIES from lib/labels.ts, or "" */
  category: string;
  /** 2–3 sentence description in Uzbek */
  summary: string;
  silhouette: string;
  /** "SS27" / "AW27" / "" */
  season: string;
  styles: Style[];
  fabric: { main: string; alternatives: string[]; weight: string };
  /** dominant colours with an approximate hex */
  colors: { name: string; hex: string }[];
  /** construction details per zone: Yoqa, Yeng, Old, Orqa, Etak, Zastyojka, Cho‘ntak … */
  details: { zone: string; text: string }[];
  /** points of measure for base size M, cm; m = null when it cannot be estimated */
  pom: { code: string; name: string; m: number | null; tolerance: string }[];
  /** bill of materials */
  bom: { item: string; spec: string; qty: string }[];
  /** sewing / construction steps in order */
  construction: string[];
  /** skills a designer needs to finish this tech pack */
  skills: Skill[];
  /** what to order from a designer, e.g. "Tech pack", "Andoza (DXF)", "Grading" */
  deliverables: string[];
  /** open questions to clarify before production */
  questions: string[];
}

export interface AiTechpackResponse extends AiMeta {
  ok: true;
  techpack: TechPack;
}

/* ---------------- health ---------------- */

export interface AiHealth {
  ok: true;
  /** an API key is set on the proxy */
  configured: boolean;
  model: string;
  mock: boolean;
}

export type AiResult<K extends AiKind> = (K extends "brief" ? AiBriefResponse : AiTechpackResponse) | AiError;
