import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBody, mockResult, parseOutput, runGemini } from "../../lib/ai/gemini";
import type { AiBriefFields, TechPack } from "../../lib/ai/contract";

const TODAY = "2026-12-14";
const TEXT = "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.";
const KEY = "AIzaTEST-secret-key-1234567890";
const IMAGE = "A".repeat(400);

function geminiReply(obj: unknown, extra: Record<string, unknown> = {}) {
  return {
    candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(obj) }] }, finishReason: "STOP" }],
    usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 500, thoughtsTokenCount: 40, totalTokenCount: 1740 },
    modelVersion: "gemini-3.1-flash-lite",
    ...extra,
  };
}

function fakeFetch(status: number, body: unknown, seen: { url?: string; init?: RequestInit } = {}): typeof fetch {
  return (async (url: RequestInfo | URL, init?: RequestInit) => {
    seen.url = String(url);
    seen.init = init;
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
}

test("parseOutput(brief) drops unknown enums, coerces numbers, caps arrays", () => {
  const out = parseOutput(
    "brief",
    {
      title: "  Yozgi   ko‘ylak  ",
      category: "Ayollar ko'ylagi",
      season: "ss27",
      fabric: "paxta",
      quantity: "500",
      sizes: ["S", "M", "M", "L"],
      deadline: "31-may",
      deliverables: ["3 eskiz", "Tech pack"],
      budgetFrom: 10_000_000,
      budgetTo: "7 000 000",
      skills: ["tech-pack", "sewing", "CLO 3D", "grading"],
      styles: ["minimalizm", "boho", "sport", "klassika", "romantik"],
      sampleBy: "none",
      estimated: ["budgetFrom", "colour"],
      evidence: [
        { field: "quantity", quote: "500 DONA" },
        { field: "fabric", quote: "ipakdan" },
        { field: "nope", quote: "yozgi" },
      ],
      questions: [
        { field: "sampleBy", text: "Namunani kim tikadi?", options: [{ label: "O‘z sexim", value: "company" }, { label: "Bilmayman", value: "maybe" }] },
        { field: "budget", text: "Byudjet?", options: [{ label: "7–10 mln", value: "7 000 000 - 10 000 000" }] },
        { field: "colour", text: "Rang?", options: [{ label: "Oq", value: "white" }] },
        { field: "deadline", text: "Qachon?", options: [{ label: "2 oyda", value: "2027-02-12" }] },
        { field: "quantity", text: "Nechta?", options: [{ label: "500", value: "500" }] },
      ],
    },
    { text: TEXT, today: TODAY },
  ) as AiBriefFields;
  assert.equal(out.title, "Yozgi ko‘ylak");
  assert.equal(out.category, "Ayollar ko‘ylagi");
  assert.equal(out.season, "SS27");
  assert.equal(out.quantity, 500);
  assert.deepEqual(out.sizes, ["S", "M", "L"]);
  assert.equal(out.deadline, "");
  assert.equal(out.budgetFrom, 7_000_000);
  assert.equal(out.budgetTo, 10_000_000);
  assert.deepEqual(out.skills, ["tech-pack", "clo-3d", "grading"]);
  assert.deepEqual(out.styles, ["minimalizm", "sport", "klassika"]);
  assert.equal(out.sampleBy, "");
  assert.deepEqual(out.estimated, ["budgetFrom"]);
  assert.deepEqual(out.evidence, [{ field: "quantity", quote: "500 dona" }]);
  assert.equal(out.questions.length, 3);
  assert.deepEqual(out.questions[0]!.options, [{ label: "O‘z sexim", value: "company" }]);
  assert.equal(out.questions[1]!.options[0]!.value, "7000000-10000000");
  assert.equal(out.questions[2]!.field, "deadline");
});

test("parseOutput rejects junk with AiError upstream, accepts fenced JSON", () => {
  for (const junk of [null, 42, "not json", [], {}]) {
    const out = parseOutput("brief", junk, { text: TEXT, today: TODAY });
    assert.equal((out as { error?: string }).error, "upstream", JSON.stringify(junk));
  }
  const fenced = parseOutput("brief", '```json\n{"title":"Palto","category":"Ustki kiyim","quantity":200}\n```');
  assert.equal((fenced as AiBriefFields).category, "Ustki kiyim");
  assert.equal(parseOutput("techpack", { isGarment: true }).hasOwnProperty("error"), true);
});

test("parseOutput(techpack) normalises colours, confidence, POM and enums", () => {
  const tp = parseOutput("techpack", {
    isGarment: "true",
    confidence: 85,
    garment: "Palto",
    category: "Coats",
    styles: ["klassika", "gothic"],
    colors: [{ name: "Qora", hex: "000" }, { name: "Bej", hex: "beige" }],
    pom: [
      { code: "a", name: "Ko‘krak kengligi", m: "56,5", tolerance: "1" },
      { code: "D", name: "Uzunlik", m: "?", tolerance: "±1,5 sm" },
      { code: "X", name: "", m: 10 },
    ],
    bom: [{ item: "Asosiy mato", spec: "Jun 80%", qty: "2,4 m" }],
    skills: ["tech-pack", "pattern"],
    construction: Array.from({ length: 30 }, (_, i) => `Qadam ${i + 1}`),
  }) as TechPack;
  assert.equal(tp.isGarment, true);
  assert.equal(tp.confidence, 0.85);
  assert.equal(tp.category, "");
  assert.deepEqual(tp.styles, ["klassika"]);
  assert.deepEqual(tp.colors, [{ name: "Qora", hex: "#000000" }, { name: "Bej", hex: "" }]);
  assert.deepEqual(tp.pom, [
    { code: "A", name: "Ko‘krak kengligi", m: 56.5, tolerance: "±1 sm" },
    { code: "D", name: "Uzunlik", m: null, tolerance: "±1,5 sm" },
  ]);
  assert.deepEqual(tp.skills, ["tech-pack"]);
  assert.equal(tp.construction.length, 16);
  const notGarment = parseOutput("techpack", { isGarment: false, confidence: 0.1 }) as TechPack;
  assert.equal(notGarment.isGarment, false);
  assert.ok(notGarment.summary.length > 0);
});

test("buildBody: JSON schema, image part, temperature only for Gemini 2.x", () => {
  const b = buildBody("techpack", { image: IMAGE, mime: "image/png", note: "500 dona" }, { model: "gemini-3.1-flash-lite", today: TODAY }) as {
    contents: { parts: Record<string, unknown>[] }[];
    generationConfig: Record<string, unknown>;
    systemInstruction: { parts: { text: string }[] };
  };
  assert.equal(b.generationConfig.responseMimeType, "application/json");
  assert.ok(b.generationConfig.responseJsonSchema);
  assert.equal(b.generationConfig.temperature, undefined);
  assert.deepEqual(b.generationConfig.thinkingConfig, { thinkingLevel: "low" });
  assert.deepEqual(b.contents[0]!.parts[0], { inline_data: { mime_type: "image/png", data: IMAGE } });
  assert.match(String(b.contents[0]!.parts[1]!.text), /500 dona/);
  assert.match(b.systemInstruction.parts[0]!.text, /tech pack/i);
  const old = buildBody("brief", { text: TEXT, today: TODAY }, { model: "gemini-2.5-flash-lite" }) as { generationConfig: Record<string, unknown> };
  assert.equal(old.generationConfig.temperature, 0.2);
  assert.equal(old.generationConfig.thinkingConfig, undefined);
});

test("runGemini: success maps usage, model and sends the key only as a header", async () => {
  const seen: { url?: string; init?: RequestInit } = {};
  const brief = (mockResult("brief", { text: TEXT, today: TODAY }) as { brief: AiBriefFields }).brief;
  const r = await runGemini("brief", { text: TEXT, today: TODAY }, { apiKey: KEY, fetchImpl: fakeFetch(200, geminiReply(brief), seen) });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.model, "gemini-3.1-flash-lite");
  assert.deepEqual(r.usage, { input: 1200, output: 540 });
  assert.equal(r.brief.category, "Ayollar ko‘ylagi");
  assert.match(seen.url!, /\/v1beta\/models\/gemini-3\.1-flash-lite:generateContent$/);
  assert.ok(!seen.url!.includes(KEY));
  assert.equal((seen.init!.headers as Record<string, string>)["x-goog-api-key"], KEY);
});

test("runGemini maps 429 / 500 / bad key / blocked / abort / no key", async () => {
  const req = { text: TEXT, today: TODAY };
  const r429 = await runGemini("brief", req, {
    apiKey: KEY,
    fetchImpl: fakeFetch(429, { error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "quota", details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "37s" }] } }),
  });
  assert.deepEqual([r429.ok, !r429.ok && r429.error, !r429.ok && r429.retryAfter], [false, "rate_limited", 37]);

  const r500 = await runGemini("brief", req, { apiKey: KEY, fetchImpl: fakeFetch(500, { error: { code: 500, status: "INTERNAL" } }) });
  assert.equal(!r500.ok && r500.error, "upstream");

  const badKey = await runGemini("brief", req, {
    apiKey: KEY,
    fetchImpl: fakeFetch(400, { error: { code: 400, status: "INVALID_ARGUMENT", message: `API key not valid: ${KEY}`, details: [{ reason: "API_KEY_INVALID" }] } }),
  });
  assert.equal(!badKey.ok && badKey.error, "upstream");
  assert.ok(!badKey.ok && !badKey.message.includes(KEY));

  const blockedPrompt = await runGemini("brief", req, { apiKey: KEY, fetchImpl: fakeFetch(200, { promptFeedback: { blockReason: "SAFETY" } }) });
  assert.equal(!blockedPrompt.ok && blockedPrompt.error, "upstream");
  const blockedCandidate = await runGemini("brief", req, { apiKey: KEY, fetchImpl: fakeFetch(200, { candidates: [{ finishReason: "SAFETY" }] }) });
  assert.equal(!blockedCandidate.ok && blockedCandidate.error, "upstream");
  const empty = await runGemini("brief", req, { apiKey: KEY, fetchImpl: fakeFetch(200, { candidates: [] }) });
  assert.equal(!empty.ok && empty.error, "upstream");
  const garbage = await runGemini("brief", req, { apiKey: KEY, fetchImpl: fakeFetch(200, "<html>oops</html>") });
  assert.equal(!garbage.ok && garbage.error, "upstream");

  const ctrl = new AbortController();
  ctrl.abort();
  const aborted = await runGemini("brief", req, {
    apiKey: KEY,
    signal: ctrl.signal,
    fetchImpl: (async () => {
      throw new DOMException("aborted", "AbortError");
    }) as typeof fetch,
  });
  assert.equal(!aborted.ok && aborted.error, "timeout");

  const noKey = await runGemini("brief", req, { apiKey: "", fetchImpl: fakeFetch(200, {}) });
  assert.equal(!noKey.ok && noKey.error, "not_configured");
});

test("mockResult is deterministic and already contract-clean", () => {
  const a = mockResult("brief", { text: TEXT, today: TODAY });
  const b = mockResult("brief", { text: TEXT, today: TODAY });
  assert.deepEqual(a, b);
  assert.ok(a.ok && a.mock && a.brief.deadline === "2027-05-31");
  if (a.ok) assert.deepEqual(parseOutput("brief", a.brief, { text: TEXT, today: TODAY }), a.brief);
  const t = mockResult("techpack", { image: IMAGE, mime: "image/jpeg" });
  assert.ok(t.ok && t.mock && t.techpack.pom.length > 5);
  if (t.ok) assert.deepEqual(parseOutput("techpack", t.techpack), t.techpack);
});
