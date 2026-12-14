import {
  AI_LIMITS,
  AI_ROUTES,
  type AiBriefRequest,
  type AiBriefResponse,
  type AiError,
  type AiErrorCode,
  type AiHealth,
  type AiTechpackRequest,
  type AiTechpackResponse,
  type TechPack,
} from "./contract";
import { DEFAULT_MODEL, runGemini } from "./gemini";
import { todayIso } from "./draft";

// Browser-side AI client. Picks a transport in this order:
//   1. "proxy"       — NEXT_PUBLIC_AI_URL is set: POST to the Cloudflare Worker,
//                      which holds the Gemini key (the real setup).
//   2. "browser-key" — a Gemini key the user pasted on this device (demo only):
//                      call Gemini straight from the browser via runGemini().
//   3. "off"         — nothing configured: every call returns AiError not_configured,
//                      and the Smart Brief falls back to the offline parser.
// Every function resolves to a result object; nothing here throws.

export type AiMode = "proxy" | "browser-key" | "off";

/** Worker base URL, inlined at build time. Empty = no proxy. */
export const AI_URL = (process.env.NEXT_PUBLIC_AI_URL ?? "").trim().replace(/\/+$/, "");

const KEY_STORE = "andoza:ai:key";
const KEY_EVENT = "andoza:ai:key";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const HEALTH_TIMEOUT_MS = 8_000;

/* ---------------- errors ---------------- */

const MESSAGES: Record<AiErrorCode, string> = {
  bad_request: "So‘rov noto‘g‘ri. Matn yoki rasmni tekshirib, qayta yuboring.",
  too_large: "Fayl juda katta. Kichikroq rasm tanlang.",
  forbidden_origin: "AI bu sayt manzilidan so‘rov qabul qilmadi.",
  rate_limited: "So‘rovlar ko‘payib ketdi. Biroz kutib, qayta urinib ko‘ring.",
  not_configured: "AI ulanmagan. Offline rejimda ishlayapmiz.",
  upstream: "AI javob bera olmadi. Birozdan keyin qayta urinib ko‘ring.",
  timeout: "AI 30 soniyada javob bermadi. Qayta urinib ko‘ring.",
};

export function aiError(error: AiErrorCode, message = MESSAGES[error], retryAfter?: number): AiError {
  return retryAfter ? { ok: false, error, message, retryAfter } : { ok: false, error, message };
}

const STATUS_CODE: Record<number, AiErrorCode> = {
  400: "bad_request",
  403: "forbidden_origin",
  413: "too_large",
  429: "rate_limited",
  503: "not_configured",
  504: "timeout",
};

function isAiError(x: unknown): x is AiError {
  return typeof x === "object" && x !== null && (x as AiError).ok === false && typeof (x as AiError).error === "string";
}

/* ---------------- demo key (this browser only) ---------------- */

function readKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(KEY_STORE)?.trim() ?? "";
  } catch {
    return "";
  }
}

/** True when a demo key is saved on this device. The key itself never leaves this module. */
export function hasBrowserKey(): boolean {
  return readKey().length > 0;
}

/** Save (or with null / "" remove) the demo Gemini key in this browser's localStorage. */
export function setBrowserKey(key: string | null): void {
  if (typeof window === "undefined") return;
  const clean = (key ?? "").trim();
  try {
    if (clean) window.localStorage.setItem(KEY_STORE, clean);
    else window.localStorage.removeItem(KEY_STORE);
  } catch {
    /* storage blocked (private mode): nothing to do */
  }
  window.dispatchEvent(new Event(KEY_EVENT));
}

export function aiMode(): AiMode {
  if (AI_URL) return "proxy";
  return hasBrowserKey() ? "browser-key" : "off";
}

/** For useSyncExternalStore: re-read aiMode() when the key changes (this tab or another). */
export function subscribeAiMode(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === KEY_STORE) cb();
  };
  window.addEventListener(KEY_EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(KEY_EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Snapshot used before hydration. */
export function aiModeServer(): AiMode {
  return AI_URL ? "proxy" : "off";
}

/* ---------------- transport ---------------- */

type CallOpts = { signal?: AbortSignal };

/** Runs `fn` with a signal that aborts after `ms` or when the caller's signal aborts. */
async function withTimeout<T>(ms: number, outer: AbortSignal | undefined, fn: (signal: AbortSignal) => Promise<T | AiError>): Promise<T | AiError> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, ms);
  const relay = () => ctrl.abort();
  if (outer?.aborted) ctrl.abort();
  else outer?.addEventListener("abort", relay, { once: true });
  try {
    return await fn(ctrl.signal);
  } catch (e) {
    if (timedOut) return aiError("timeout");
    if (ctrl.signal.aborted) return aiError("timeout", "So‘rov bekor qilindi.");
    if (e instanceof TypeError) return aiError("upstream", "AI serveriga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.");
    return aiError("upstream");
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", relay);
  }
}

async function proxyFetch(path: string, init: RequestInit): Promise<unknown | AiError> {
  const res = await fetch(`${AI_URL}${path}`, { ...init, mode: "cors", credentials: "omit" });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (isAiError(data)) return { ...data, message: data.message || (MESSAGES[data.error] ?? MESSAGES.upstream) };
  if (!res.ok) {
    const code = STATUS_CODE[res.status] ?? "upstream";
    const retry = Number(res.headers.get("retry-after")) || undefined;
    return aiError(code, MESSAGES[code], retry);
  }
  return data;
}

function proxyPost(path: string, body: unknown, signal: AbortSignal) {
  return proxyFetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}

function browserFetch(input: RequestInfo | URL, init?: RequestInit) {
  return fetch(input, init);
}

/* ---------------- health ---------------- */

export async function getHealth(opts: CallOpts = {}): Promise<AiHealth | AiError> {
  const mode = aiMode();
  if (mode === "off") return aiError("not_configured");
  if (mode === "browser-key") return { ok: true, configured: true, model: DEFAULT_MODEL, mock: false };
  return withTimeout<AiHealth>(HEALTH_TIMEOUT_MS, opts.signal, async (signal) => {
    const data = await proxyFetch(AI_ROUTES.health, { method: "GET", signal });
    if (isAiError(data)) return data;
    const h = data as Partial<AiHealth> | null;
    if (!h || h.ok !== true) return aiError("upstream");
    return { ok: true, configured: Boolean(h.configured), model: String(h.model ?? ""), mock: Boolean(h.mock) };
  });
}

/* ---------------- 1. sentence → brief ---------------- */

export async function aiBrief(input: string | AiBriefRequest, opts: CallOpts = {}): Promise<AiBriefResponse | AiError> {
  const req: AiBriefRequest = typeof input === "string" ? { text: input, today: todayIso() } : input;
  const text = String(req.text ?? "").replace(/\s+/g, " ").trim();
  if (text.length < 3) return aiError("bad_request", "Avval nima kerakligini bir jumlada yozing.");
  if (text.length > AI_LIMITS.textMax) return aiError("too_large", `Matn ${AI_LIMITS.textMax} belgidan oshmasin.`);
  const body: AiBriefRequest = { text, today: req.today || todayIso() };

  const mode = aiMode();
  if (mode === "off") return aiError("not_configured");
  return withTimeout<AiBriefResponse>(AI_LIMITS.timeoutMs, opts.signal, async (signal) => {
    const data =
      mode === "proxy"
        ? await proxyPost(AI_ROUTES.brief, body, signal)
        : await runGemini("brief", body, { apiKey: readKey(), fetchImpl: browserFetch, signal });
    if (isAiError(data)) return data;
    const r = data as Partial<AiBriefResponse> | null;
    if (!r || r.ok !== true || typeof r.brief !== "object" || r.brief === null) return aiError("upstream", "AI javobi tushunarsiz bo‘ldi.");
    return r as AiBriefResponse;
  });
}

/* ---------------- 2. image → tech pack ---------------- */

export type PreparedImage = { image: string; mime: "image/jpeg"; width: number; height: number; bytes: number };

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall through to <img> (older Safari, unusual formats) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result ?? "");
      resolve(s.slice(s.indexOf(",") + 1));
    };
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/**
 * Decode, downscale to AI_LIMITS.imageMaxSide (longest side), re-encode as JPEG ~0.85
 * on a white background, return base64 without the data: prefix.
 */
export async function prepareImage(file: Blob): Promise<PreparedImage | AiError> {
  if (file.type && !file.type.startsWith("image/")) return aiError("bad_request", "Faqat rasm yuklang: JPG, PNG yoki WebP.");
  if (file.size > MAX_UPLOAD_BYTES) return aiError("too_large", "Rasm 10 MB dan katta. Kichikroq rasm tanlang.");
  if (file.size === 0) return aiError("bad_request", "Fayl bo‘sh. Boshqa rasm tanlang.");

  let decoded: Awaited<ReturnType<typeof decode>>;
  try {
    decoded = await decode(file);
  } catch {
    return aiError("bad_request", "Bu rasmni o‘qib bo‘lmadi. JPG yoki PNG formatda yuboring.");
  }
  try {
    const { width: w0, height: h0 } = decoded;
    if (!w0 || !h0) return aiError("bad_request", "Bu rasmni o‘qib bo‘lmadi. JPG yoki PNG formatda yuboring.");
    const scale = Math.min(1, AI_LIMITS.imageMaxSide / Math.max(w0, h0));
    const width = Math.max(1, Math.round(w0 * scale));
    const height = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return aiError("bad_request", "Brauzer rasmni kichraytira olmadi.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, width, height);

    for (const q of [0.85, 0.72, 0.6]) {
      const blob = await toBlob(canvas, q);
      if (!blob) break;
      if (blob.size <= AI_LIMITS.imageMaxBytes) {
        return { image: await blobToBase64(blob), mime: "image/jpeg", width, height, bytes: blob.size };
      }
    }
    return aiError("too_large", "Rasmni yetarlicha kichraytirib bo‘lmadi. Boshqa rasm tanlang.");
  } finally {
    decoded.close();
  }
}

export type TechpackStep = "resize" | "analyze";

export async function aiTechpack(
  file: File | Blob,
  note?: string,
  opts: CallOpts & { onStep?: (step: TechpackStep) => void } = {},
): Promise<AiTechpackResponse | AiError> {
  const mode = aiMode();
  if (mode === "off") return aiError("not_configured");

  opts.onStep?.("resize");
  const img = await prepareImage(file);
  if ("ok" in img) return img;
  if (opts.signal?.aborted) return aiError("timeout", "So‘rov bekor qilindi.");

  const cleanNote = String(note ?? "").replace(/\s+/g, " ").trim().slice(0, AI_LIMITS.noteMax);
  const body: AiTechpackRequest = { image: img.image, mime: img.mime, ...(cleanNote ? { note: cleanNote } : {}) };

  opts.onStep?.("analyze");
  return withTimeout<AiTechpackResponse>(AI_LIMITS.timeoutMs, opts.signal, async (signal) => {
    const data =
      mode === "proxy"
        ? await proxyPost(AI_ROUTES.techpack, body, signal)
        : await runGemini("techpack", body, { apiKey: readKey(), fetchImpl: browserFetch, signal });
    if (isAiError(data)) return data;
    const r = data as Partial<AiTechpackResponse> | null;
    if (!r || r.ok !== true || typeof r.techpack !== "object" || r.techpack === null) return aiError("upstream", "AI javobi tushunarsiz bo‘ldi.");
    return { ...(r as AiTechpackResponse), techpack: normalizeTechpack(r.techpack) };
  });
}

/* ---------------- defensive shape (the UI never crashes on a partial answer) ---------------- */

const str = (v: unknown, max = 400) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const arr = <T,>(v: unknown, map: (x: unknown) => T | null, max = 40): T[] =>
  Array.isArray(v) ? v.map(map).filter((x): x is T => x !== null).slice(0, max) : [];
const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

export function normalizeTechpack(raw: unknown): TechPack {
  const t = obj(raw);
  const f = obj(t.fabric);
  const conf = Number(t.confidence);
  return {
    isGarment: t.isGarment !== false,
    confidence: Number.isFinite(conf) ? Math.max(0, Math.min(1, conf > 1 ? conf / 100 : conf)) : 0,
    garment: str(t.garment, 120),
    category: str(t.category, 60),
    summary: str(t.summary, 900),
    silhouette: str(t.silhouette, 300),
    season: str(t.season, 8),
    styles: arr(t.styles, (x) => (typeof x === "string" ? (x as TechPack["styles"][number]) : null), 6),
    fabric: {
      main: str(f.main, 160),
      alternatives: arr(f.alternatives, (x) => str(x, 80) || null, 6),
      weight: str(f.weight, 60),
    },
    colors: arr(t.colors, (x) => {
      const c = obj(x);
      const name = str(c.name, 40);
      const hex = str(c.hex, 9);
      return name || hex ? { name, hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : "" } : null;
    }, 8),
    details: arr(t.details, (x) => {
      const d = obj(x);
      const text = str(d.text, 300);
      return text ? { zone: str(d.zone, 40), text } : null;
    }, 16),
    pom: arr(t.pom, (x) => {
      const p = obj(x);
      const name = str(p.name, 80);
      const m = typeof p.m === "number" && Number.isFinite(p.m) ? Math.round(p.m * 10) / 10 : null;
      return name ? { code: str(p.code, 12), name, m, tolerance: str(p.tolerance, 20) } : null;
    }, 30),
    bom: arr(t.bom, (x) => {
      const b = obj(x);
      const item = str(b.item, 80);
      return item ? { item, spec: str(b.spec, 160), qty: str(b.qty, 40) } : null;
    }, 30),
    construction: arr(t.construction, (x) => str(x, 240) || null, 24),
    skills: arr(t.skills, (x) => (typeof x === "string" ? (x as TechPack["skills"][number]) : null), 8),
    deliverables: arr(t.deliverables, (x) => str(x, 48) || null, 10),
    questions: arr(t.questions, (x) => str(x, 240) || null, 8),
  };
}

/* ---------------- cost (taxminiy) ---------------- */

/** USD per 1M tokens. Taxminiy: Gemini Flash-Lite list price, December 2026. */
export const AI_PRICE_TAXMINIY: Record<string, { input: number; output: number }> = {
  "flash-lite": { input: 0.25, output: 1.5 },
};

/** so‘m per 1 USD. Taxminiy. */
export const USD_TO_SOM_TAXMINIY = 12_700;

export function estimateCostUsd(model: string, usage?: { input: number; output: number }): number | null {
  if (!usage) return null;
  const key = Object.keys(AI_PRICE_TAXMINIY).find((k) => model.toLowerCase().includes(k)) ?? "flash-lite";
  const p = AI_PRICE_TAXMINIY[key]!;
  return (usage.input * p.input + usage.output * p.output) / 1_000_000;
}

export function toSom(usd: number): number {
  return usd * USD_TO_SOM_TAXMINIY;
}

/** "$0.0031" / "≈ 39 so‘m" — for the meta line. */
export function formatCost(usd: number): { usd: string; som: string } {
  const digits = usd >= 0.01 ? 3 : usd >= 0.001 ? 4 : 5;
  const som = toSom(usd);
  return {
    usd: `$${usd.toFixed(digits)}`,
    som: som < 1 ? "< 1 so‘m" : `${Math.round(som).toLocaleString("ru-RU").replace(/\s/g, " ")} so‘m`,
  };
}
