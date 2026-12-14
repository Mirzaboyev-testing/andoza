import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, type Env } from "../src/index";

const ORIGIN = "http://localhost:3100";
const BASE = "https://andoza-ai.example.workers.dev";
const env: Env = { ALLOWED_ORIGINS: `https://mirzaboyev-testing.github.io,${ORIGIN}`, MODEL: "gemini-3.1-flash-lite", AI_MOCK: "0" };
const TEXT = "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.";

function post(path: string, body: unknown, origin: string | null = ORIGIN): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (origin) headers.origin = origin;
  return new Request(`${BASE}${path}`, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
}

test("CORS preflight from an allowed origin", async () => {
  const res = await handle(
    new Request(`${BASE}/v1/brief`, { method: "OPTIONS", headers: { origin: ORIGIN, "access-control-request-method": "POST" } }),
    env,
  );
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), ORIGIN);
  assert.match(res.headers.get("access-control-allow-methods")!, /POST/);
  assert.match(res.headers.get("access-control-allow-headers")!, /Content-Type/i);
  assert.equal(res.headers.get("vary"), "Origin");
});

test("forbidden origin and missing origin are rejected; health works without Origin", async () => {
  const bad = await handle(post("/v1/brief", { text: TEXT, today: "2026-12-14" }, "https://evil.example"), env);
  assert.equal(bad.status, 403);
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
  assert.equal((await bad.json()).error, "forbidden_origin");

  const none = await handle(post("/v1/brief", { text: TEXT }, null), env);
  assert.equal(none.status, 403);

  const health = await handle(new Request(`${BASE}/v1/health`), env);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("cache-control"), "no-store");
  assert.deepEqual(await health.json(), { ok: true, configured: false, model: "gemini-3.1-flash-lite", mock: false });
});

test("too_large, bad mime, bad JSON", async () => {
  const longText = await handle(post("/v1/brief", { text: "a".repeat(1300), today: "2026-12-14" }), env);
  assert.equal(longText.status, 413);
  assert.equal((await longText.json()).error, "too_large");

  const bigImage = await handle(post("/v1/techpack", { image: "A".repeat(2_100_000), mime: "image/jpeg" }), env);
  assert.equal(bigImage.status, 413);

  const gif = await handle(post("/v1/techpack", { image: "R0lGODlh".repeat(20), mime: "image/gif" }), env);
  assert.equal(gif.status, 400);
  assert.equal((await gif.json()).error, "bad_request");

  const notJson = await handle(post("/v1/brief", "{oops"), env);
  assert.equal(notJson.status, 400);
});

test("mock mode answers both routes without a key", async () => {
  const mockEnv = { ...env, AI_MOCK: "1" };
  const res = await handle(post("/v1/brief", { text: TEXT, today: "2026-12-14" }), mockEnv);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.mock, true);
  assert.equal(body.brief.quantity, 500);

  const tp = await handle(post("/v1/techpack", { image: "A".repeat(400), mime: "image/jpeg", note: "yozgi" }), mockEnv);
  assert.equal(tp.status, 200);
  assert.equal((await tp.json()).techpack.isGarment, true);
});

test("not_configured without a key; rate limit; real path with a fake Gemini; timeout", async () => {
  const nc = await handle(post("/v1/brief", { text: TEXT, today: "2026-12-14" }), env);
  assert.equal(nc.status, 503);
  assert.equal((await nc.json()).error, "not_configured");

  const limited = await handle(post("/v1/brief", { text: TEXT }), { ...env, RATE_LIMITER: { limit: async () => ({ success: false }) } });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.equal((await limited.json()).retryAfter, 60);

  const reply = { title: "Palto · 200 dona", category: "Ustki kiyim", quantity: 200, skills: ["tech-pack"], questions: [] };
  const fakeGemini = (async () =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] }, finishReason: "STOP" }] }), {
      status: 200,
    })) as typeof fetch;
  const ok = await handle(post("/v1/brief", { text: TEXT, today: "2026-12-14" }), { ...env, GEMINI_API_KEY: "k-123456789" }, { fetchImpl: fakeGemini });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).brief.category, "Ustki kiyim");

  const hang = ((_url: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    })) as typeof fetch;
  const slow = await handle(post("/v1/brief", { text: TEXT, today: "2026-12-14" }), { ...env, GEMINI_API_KEY: "k-123456789" }, { fetchImpl: hang, timeoutMs: 30 });
  assert.equal(slow.status, 504);
  assert.equal((await slow.json()).error, "timeout");
});
