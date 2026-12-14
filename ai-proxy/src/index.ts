import { AI_LIMITS, AI_ROUTES, type AiError, type AiHealth, type AiKind } from "../../lib/ai/contract";
import { AI_ERROR_STATUS, DEFAULT_MODEL, aiError, isAiError, mockResult, runGemini, validateRequest } from "../../lib/ai/gemini";

// ANDOZA AI proxy (Cloudflare Worker). Holds GEMINI_API_KEY so the static site never sees it.
// Checks origin, body size and a per-IP rate limit, then calls Gemini via lib/ai/gemini.ts.
// Logs only route, status, ms, model and token counts: never the image, the text or the key.

interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  GEMINI_API_KEY?: string;
  MODEL?: string;
  AI_MOCK?: string;
  ALLOWED_ORIGINS?: string;
  RATE_LIMITER?: RateLimiter;
}

/** Test seams; production uses the defaults. */
export interface Deps {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const UPSTREAM_TIMEOUT_MS = 25_000;
const RETRY_AFTER_S = 60;

const ROUTE_KIND: Record<string, AiKind | "health"> = {
  [AI_ROUTES.health]: "health",
  [AI_ROUTES.brief]: "brief",
  [AI_ROUTES.techpack]: "techpack",
};

/** Raw body caps: brief = text + JSON overhead; techpack = base64 of the max image + note. */
const BODY_MAX: Record<AiKind, number> = {
  brief: 16 * 1024,
  techpack: Math.ceil(AI_LIMITS.imageMaxBytes / 3) * 4 + 16 * 1024,
};

function allowedOrigins(env: Env): Set<string> {
  return new Set(
    (env.ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((s) => s.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  );
}

function json(body: unknown, status: number, origin: string | null, extra: Record<string, string> = {}): Response {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    vary: "Origin",
    ...extra,
  };
  if (origin) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-expose-headers"] = "Retry-After";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function fail(e: AiError, origin: string | null, status = AI_ERROR_STATUS[e.error]): Response {
  return json(e, status, origin, e.retryAfter ? { "retry-after": String(e.retryAfter) } : {});
}

/** Reads the body as text, giving up as soon as it passes `max` bytes. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

function log(entry: Record<string, unknown>): void {
  console.log(JSON.stringify(entry));
}

export async function handle(request: Request, env: Env, deps: Deps = {}): Promise<Response> {
  const t0 = Date.now();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const kind = ROUTE_KIND[path];
  const originHeader = request.headers.get("origin");
  const origin = originHeader && allowedOrigins(env).has(originHeader) ? originHeader : null;

  if (!kind) return fail(aiError("bad_request", "Bunday manzil yo‘q."), origin, 404);
  if (originHeader && !origin) return fail(aiError("forbidden_origin"), null);

  if (request.method === "OPTIONS") {
    if (!origin) return fail(aiError("forbidden_origin"), null);
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": kind === "health" ? "GET, OPTIONS" : "POST, OPTIONS",
        "access-control-allow-headers": "Content-Type",
        "access-control-max-age": "86400",
        "cache-control": "no-store",
        vary: "Origin",
      },
    });
  }

  if (kind === "health") {
    if (request.method !== "GET") return fail(aiError("bad_request", "Faqat GET."), origin, 405);
    const health: AiHealth = {
      ok: true,
      configured: Boolean(env.GEMINI_API_KEY?.trim()),
      model: env.MODEL?.trim() || DEFAULT_MODEL,
      mock: env.AI_MOCK === "1",
    };
    return json(health, 200, origin);
  }

  // AI routes: only from an allowed site (browsers always send Origin on cross-site POST)
  if (!origin) return fail(aiError("forbidden_origin"), null);
  if (request.method !== "POST") return fail(aiError("bad_request", "Faqat POST."), origin, 405);

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  if (env.RATE_LIMITER) {
    let allowed = true;
    try {
      allowed = (await env.RATE_LIMITER.limit({ key: `${ip}:${kind}` })).success;
    } catch {
      allowed = true; // never block users because the limiter itself failed
    }
    if (!allowed) {
      log({ route: path, status: 429, ms: Date.now() - t0 });
      return fail(aiError("rate_limited", undefined, RETRY_AFTER_S), origin);
    }
  }

  const text = await readCapped(request, BODY_MAX[kind]);
  if (text === null) return fail(aiError("too_large"), origin);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(aiError("bad_request", "So‘rov tanasi JSON emas."), origin);
  }
  const checked = validateRequest(kind, body);
  if (isAiError(checked)) return fail(checked, origin);

  if (env.AI_MOCK === "1") {
    const result = mockResult(kind, checked.req);
    log({ route: path, status: 200, ms: Date.now() - t0, model: "mock" });
    return json(result, 200, origin);
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) return fail(aiError("not_configured"), origin);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), deps.timeoutMs ?? UPSTREAM_TIMEOUT_MS);
  const fetchImpl = deps.fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  try {
    const result = await runGemini(kind, checked.req, { apiKey, model: env.MODEL, fetchImpl, signal: ctrl.signal });
    const status = result.ok ? 200 : AI_ERROR_STATUS[result.error];
    log({
      route: path,
      status,
      ms: Date.now() - t0,
      ...(result.ok ? { model: result.model, aiMs: result.ms, in: result.usage?.input, out: result.usage?.output } : { error: result.error }),
    });
    return result.ok ? json(result, 200, origin) : fail(result, origin);
  } finally {
    clearTimeout(timer);
  }
}

const worker = {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env);
  },
};

export default worker;
