import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";
import { CATEGORIES, SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import { dateUz, somRange } from "@/lib/format";
import type { BriefDraft, BriefQuestion, DraftField, Evidence, ParsedBrief, QuestionField } from "./types";
import { SKILL_KEYS, STYLE_KEYS, estimateBudget, formatQty, pickCover, todayIso } from "./draft";
import { normalizeUz, parseBriefHeuristic } from "./heuristic";

// Smart Brief parser. With ANTHROPIC_API_KEY set it asks Claude for a structured
// brief (JSON schema output, validated with zod); any error, refusal, timeout or
// missing key falls back to the offline Uzbek heuristic. The key never leaves the server.

const MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 12_000;

const FIELD_KEYS = [
  "title",
  "category",
  "season",
  "fabric",
  "quantity",
  "sizes",
  "deadline",
  "deliverables",
  "budgetFrom",
  "budgetTo",
  "skills",
  "styles",
  "sampleBy",
  "cover",
] as const satisfies readonly DraftField[];
const QUESTION_FIELDS = ["category", "quantity", "deadline", "sampleBy", "budget", "fabric", "sizes"] as const satisfies readonly QuestionField[];

const ClaudeBrief = z.object({
  title: z.string(),
  category: z.enum(CATEGORIES).nullable(),
  season: z.string().nullable(),
  fabric: z.string().nullable(),
  quantity: z.number().int().nullable(),
  sizes: z.array(z.string()),
  deadline: z.string().nullable(),
  deliverables: z.array(z.string()),
  budget_from: z.number().nullable(),
  budget_to: z.number().nullable(),
  skills: z.array(z.enum(SKILL_KEYS)),
  styles: z.array(z.enum(STYLE_KEYS)),
  sample_by: z.enum(["company", "partner"]).nullable(),
  questions: z.array(
    z.object({
      field: z.enum(QUESTION_FIELDS),
      text: z.string(),
      options: z.array(z.object({ label: z.string(), value: z.string() })),
    }),
  ),
  evidence: z.array(z.object({ field: z.enum(FIELD_KEYS), quote: z.string() })),
});
type ClaudeBrief = z.infer<typeof ClaudeBrief>;

const SYSTEM = `You turn a company's one-sentence request (usually Uzbek Latin, sometimes Russian or English) into a structured fashion design brief for ANDOZA, a platform that matches companies with fashion designers in Uzbekistan.

Rules:
- Write every human-readable string (title, fabric, deliverables, question text, option labels) in Uzbek Latin with proper marks: o‘ g‘ (U+2018) and ’ for tutuq.
- title: short, e.g. "Yozgi ayollar ko‘ylagi · 500 dona".
- category: one of the allowed values, or null if unclear.
- season: "SS" (spring/summer) or "AW" (autumn/winter) + two-digit year of the next such season that has not started yet, e.g. "SS27". Infer from words like yozgi/bahorgi/kuzgi/qishki or from the deadline. null if impossible.
- fabric: e.g. "100% paxta, poplin" for paxta/cotton. null if not said.
- quantity: pieces to produce (500 dona → 500). null if not said.
- sizes: adult S–XL as ["S","M","L","XL"] unless stated; children 92–116; ["Individual"] for made-to-measure; [] for styling or print jobs.
- deadline: YYYY-MM-DD, the next future occurrence ("may oxirigacha" → last day of May; "boshida" → the 10th). null if not said.
- deliverables: what the designer hands over, e.g. ["3 eskiz","Tech pack","Grading","1 namuna"].
- budget_from / budget_to: so‘m, only if the company stated a budget ("12 mln" → 12000000 for both). Otherwise null.
- skills: designer skills needed (tech-pack for production runs, grading when several sizes are produced, print-dizayn for prints/atlas, etc.). styles: the look.
- sample_by: "company" if they sew the sample in their own workshop, "partner" if ANDOZA's partner workshop should; null if not said.
- questions: at most 3 short clarifying questions about important missing facts (always ask about sample_by and budget when missing), each with 2–4 options. Option values: sampleBy → "company" | "partner"; budget → "<from>-<to>" in so‘m; deadline → YYYY-MM-DD; quantity → digits; category → an allowed category.
- evidence: for each field you took from the text, the exact substring of the request that supports it (copy it verbatim).
Never invent facts the request contradicts. Prefer null over guessing for category, quantity, deadline and budget.`;

function allowedValuesNote(): string {
  return [
    `Allowed categories: ${CATEGORIES.join(" | ")}`,
    `Allowed skills: ${SKILL_KEYS.map((s) => `${s} (${SKILL_LABEL[s]})`).join(", ")}`,
    `Allowed styles: ${STYLE_KEYS.map((s) => `${s} (${STYLE_LABEL[s]})`).join(", ")}`,
  ].join("\n");
}

async function askClaude(text: string, now: Date): Promise<ClaudeBrief> {
  const client = new Anthropic();
  const res = await client.beta.messages.parse(
    {
      model: MODEL,
      max_tokens: 4096,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: `${SYSTEM}\n\n${allowedValuesNote()}`,
      messages: [{ role: "user", content: `Today is ${todayIso(now)}.\n\nCompany request:\n"""${text}"""` }],
      output_config: { effort: "low", format: betaZodOutputFormat(ClaudeBrief) },
    },
    { timeout: TIMEOUT_MS, maxRetries: 0 },
  );
  if (res.stop_reason === "refusal") throw new Error("refusal");
  if (!res.parsed_output) throw new Error(`no parsed output (stop_reason: ${res.stop_reason})`);
  return res.parsed_output;
}

const str = (s: string | null | undefined, max: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Validate Claude's answer, fill gaps from the heuristic, and build the shared ParsedBrief shape. */
function merge(text: string, c: ClaudeBrief, now: Date, t0: number): ParsedBrief {
  const h = parseBriefHeuristic(text, now);
  const fields: Partial<BriefDraft> = {};
  const filled: DraftField[] = [];
  const set = <K extends DraftField>(k: K, v: BriefDraft[K] | undefined | null | "") => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return false;
    fields[k] = v as BriefDraft[K];
    if (!filled.includes(k)) filled.push(k);
    return true;
  };
  const today = todayIso(now);

  set("category", c.category);
  set("season", c.season && /^(SS|AW)\d{2}$/.test(c.season) ? c.season : null);
  set("fabric", str(c.fabric, 60));
  set("quantity", c.quantity && c.quantity > 0 && c.quantity <= 1_000_000 ? c.quantity : null);
  set("sizes", c.sizes.map((s) => str(s, 12)).filter(Boolean).slice(0, 12));
  set("deadline", c.deadline && /^\d{4}-\d{2}-\d{2}$/.test(c.deadline) && c.deadline > today ? c.deadline : null);
  set("deliverables", c.deliverables.map((s) => str(s, 48)).filter(Boolean).slice(0, 10));
  set("skills", Array.from(new Set(c.skills)));
  set("styles", Array.from(new Set(c.styles)).slice(0, 3));
  set("sampleBy", c.sample_by);

  // fill anything Claude left empty from the heuristic
  for (const k of h.filled) {
    if (fields[k] === undefined && k !== "title" && k !== "cover") set(k, h.fields[k] as never);
  }

  const estimated: DraftField[] = [];
  const stated = c.budget_to && c.budget_to >= 100_000 ? { from: c.budget_from && c.budget_from > 0 ? c.budget_from : c.budget_to, to: c.budget_to } : null;
  if (stated) {
    set("budgetFrom", Math.min(stated.from, stated.to));
    set("budgetTo", Math.max(stated.from, stated.to));
  } else if (h.filled.includes("budgetTo")) {
    set("budgetFrom", h.fields.budgetFrom);
    set("budgetTo", h.fields.budgetTo);
  } else if (fields.category) {
    const m = estimateBudget(fields.category, fields.deliverables ?? [], fields.quantity ?? 0);
    fields.budgetFrom = m.from;
    fields.budgetTo = m.to;
    estimated.push("budgetFrom", "budgetTo");
  }

  const qty = fields.quantity ?? 0;
  set("title", str(c.title, 90) || (fields.category ? `${fields.category}${qty > 1 ? ` · ${formatQty(qty)} dona` : ""}` : ""));
  if (fields.category) set("cover", pickCover(fields.category, fields.fabric ?? ""));

  // evidence: locate Claude's quotes in the raw text
  const norm = normalizeUz(text);
  const evidence: Evidence[] = [];
  for (const e of c.evidence) {
    const quote = str(e.quote, 80);
    if (!quote || fields[e.field] === undefined) continue;
    const start = norm.indexOf(normalizeUz(quote));
    if (start < 0) continue;
    if (evidence.some((x) => x.start === start)) continue;
    evidence.push({ field: e.field, quote: text.slice(start, start + quote.length), start, result: describe(e.field, fields) });
  }
  evidence.sort((a, b) => a.start - b.start);

  // questions: Claude's (sanitised), minus ones already answered; else the heuristic's
  const answered = (q: QuestionField) => (q === "budget" ? !estimated.length : fields[q] !== undefined);
  let questions: BriefQuestion[] = c.questions
    .filter((q) => !answered(q.field) && q.options.length >= 2)
    .map((q) => ({
      field: q.field,
      text: str(q.text, 160),
      options: q.options.slice(0, 4).map((o) => ({ label: str(o.label, 40), value: str(o.value, 40) })),
    }))
    .filter((q) => q.options.every((o) => o.label && o.value && validOption(q.field, o.value, today)));
  if (!questions.length) questions = h.questions.filter((q) => !answered(q.field));

  return { fields, filled, estimated, questions: questions.slice(0, 3), evidence, source: "claude", ms: Date.now() - t0 };
}

function validOption(field: QuestionField, value: string, today: string): boolean {
  switch (field) {
    case "sampleBy":
      return value === "company" || value === "partner";
    case "budget":
      return /^\d{5,}-\d{5,}$/.test(value);
    case "deadline":
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && value > today;
    case "quantity":
      return /^\d+$/.test(value);
    case "category":
      return (CATEGORIES as readonly string[]).includes(value);
    default:
      return true;
  }
}

function describe(field: DraftField, f: Partial<BriefDraft>): string {
  switch (field) {
    case "deadline":
      return f.deadline ? dateUz(f.deadline) : "";
    case "quantity":
      return f.quantity ? `${formatQty(f.quantity)} dona` : "";
    case "budgetFrom":
    case "budgetTo":
      return f.budgetTo ? somRange(f.budgetFrom ?? f.budgetTo, f.budgetTo) : "";
    case "sizes":
      return (f.sizes ?? []).length > 1 ? `${f.sizes![0]}–${f.sizes![f.sizes!.length - 1]}` : (f.sizes?.[0] ?? "");
    case "skills":
      return (f.skills ?? []).map((s) => SKILL_LABEL[s]).join(", ");
    case "styles":
      return (f.styles ?? []).map((s) => STYLE_LABEL[s]).join(", ");
    case "sampleBy":
      return f.sampleBy === "company" ? "O‘z sexida" : "ANDOZA hamkor sexi";
    case "deliverables":
      return (f.deliverables ?? []).join(", ");
    default: {
      const v = f[field];
      return typeof v === "string" ? v : "";
    }
  }
}

/** Parse a one-sentence brief. Never throws: falls back to the heuristic on any problem. */
export async function parseBrief(text: string, now: Date = new Date()): Promise<ParsedBrief> {
  const t0 = Date.now();
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const c = await askClaude(text, now);
      return merge(text, c, now, t0);
    } catch (err) {
      const reason =
        err instanceof Anthropic.RateLimitError
          ? "rate limited"
          : err instanceof Anthropic.APIConnectionTimeoutError
            ? "timeout"
            : err instanceof Anthropic.APIError
              ? `API ${err.status ?? ""} ${err.message}`
              : err instanceof Error
                ? err.message
                : String(err);
      console.warn(`[smart-brief] Claude unavailable (${reason}); using the offline parser`);
    }
  }
  const h = parseBriefHeuristic(text, now);
  return { ...h, ms: Date.now() - t0 };
}
