"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import type { Skill, Style } from "@/lib/types";
import { CATEGORIES, SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/format";
import {
  ADULT_SIZES,
  COVER_LABEL,
  COVER_OPTIONS,
  DELIVERABLE_SUGGESTIONS,
  FABRIC_SUGGESTIONS,
  INDIVIDUAL_SIZE,
  KIDS_SIZES,
  SEASON_HINT,
  SKILL_KEYS,
  STYLE_KEYS,
  addDaysIso,
  emptyDraft,
  formatQty,
  pickCover,
  sanitizeDraft,
  seasonOptions,
  validateDraft,
} from "@/lib/ai/draft";
import type { BriefDraft, BriefQuestion, DraftField, MatchPreview, ParsedBrief, QuestionField } from "@/lib/ai/types";
import { createBrief, parseBriefAction, previewMatches } from "@/lib/actions/briefs";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { useToast } from "@/components/ui/toast";
import { Art } from "@/components/art/art";
import { Button, Card, inputClass } from "@/components/ui/primitives";
import { IP_OWNER_LABEL } from "@/lib/rules";
import { AiBadge, ToggleChip } from "./bits";
import { ParsedQuote } from "./parsed-quote";
import { BriefPreview, MatchList, MatchStrip } from "./brief-preview";
import { AiSourceChip } from "@/components/ai/source-chip";

// Aqlli brief: one sentence → structured, editable brief → matching designers.

const MAX = 600;

const EXAMPLES = [
  { label: "Yozgi ko‘ylak · 500 dona", text: "Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin." },
  { label: "Navro‘z kapsulasi", text: "Navro‘zga atlas naqshli 6 obrazli kapsula, 120 dona, byudjet 12 mln" },
  { label: "Bolalar trikotaji", text: "Bolalar trikotaj to‘plami 2000 dona, aprelgacha" },
];

const LOADING = ["Matn o‘qilmoqda", "Kategoriya, mato va miqdor aniqlanmoqda", "Muddat va byudjet hisoblanmoqda", "Mos dizaynerlar qidirilmoqda"];

const WHAT_AI_DOES = [
  ["Kategoriya va mavsum", "yozgi → SS27"],
  ["Mato va miqdor", "paxtadan → poplin"],
  ["Muddat", "may oxiri → 31-may"],
  ["O‘lcham va ishlar", "S–XL · tech pack"],
  ["Ko‘nikma va uslub", "grading · minimalizm"],
  ["Mos dizaynerlar", "moslik foizi bilan"],
];

const QUESTION_SHORT: Record<QuestionField, string> = {
  budget: "Byudjet",
  sampleBy: "Namuna",
  deadline: "Muddat",
  quantity: "Miqdor",
  category: "Kategoriya",
  fabric: "Mato",
  sizes: "O‘lchamlar",
  title: "Nomi",
  season: "Mavsum",
  deliverables: "Ishlar",
  budgetFrom: "Byudjet",
  budgetTo: "Byudjet",
  skills: "Ko‘nikmalar",
  styles: "Uslub",
  ipOwner: "Mualliflik",
  cover: "Muqova",
};

type Phase = "write" | "parsing" | "review";
type ListField = "sizes" | "skills" | "styles" | "deliverables";

const SCAN_CSS = `@keyframes andoza-scan{0%{transform:translateY(-120%)}100%{transform:translateY(520%)}}
.andoza-scan{animation:andoza-scan 1.6s cubic-bezier(.45,0,.55,1) infinite}
@media (prefers-reduced-motion: reduce){.andoza-scan{animation:none;opacity:0}}`;

export function SmartBrief({ companyName, today, initialText = "" }: { companyName: string; today: string; initialText?: string }) {
  const now = useMemo(() => new Date(`${today}T12:00:00`), [today]);
  const toast = useToast();
  const [text, setText] = useState(initialText.slice(0, MAX));
  const [phase, setPhase] = useState<Phase>("write");
  const [tick, setTick] = useState(0);
  const [parsed, setParsed] = useState<ParsedBrief | null>(null);
  const [parsedText, setParsedText] = useState("");
  const [draft, setDraft] = useState<BriefDraft>(() => emptyDraft(new Date(`${today}T12:00:00`)));
  const [touched, setTouched] = useState<DraftField[]>([]);
  const [answers, setAnswers] = useState<Partial<Record<QuestionField, string>>>({});
  const [budgetRev, setBudgetRev] = useState(0);
  const [matchState, setMatchState] = useState<{ key: string; list: MatchPreview[] } | null>(null);
  const [newDeliverable, setNewDeliverable] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  /* ---------- parse ---------- */
  async function run() {
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean.length < 3) {
      toast("Avval nima kerakligini bir jumlada yozing", "error");
      textRef.current?.focus();
      return;
    }
    setPhase("parsing");
    setTick(0);
    const started = Date.now();
    const timer = setInterval(() => setTick((t) => t + 1), 480);
    try {
      const r = await parseBriefAction(clean);
      const wait = 1300 - (Date.now() - started);
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      setDraft(sanitizeDraft({ ...emptyDraft(now), ...r.fields }, now));
      setParsed(r);
      setParsedText(clean);
      setTouched([]);
      setAnswers({});
      setBudgetRev((v) => v + 1);
      setMatchState(null);
      setPhase("review");
      requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch {
      toast("Tahlil qilib bo‘lmadi. Qayta urinib ko‘ring.", "error");
      setPhase("write");
    } finally {
      clearInterval(timer);
    }
  }

  // A ?text= link (sign-up "Nima kerak?", README demo link) runs the parser right away.
  const autoRun = useEffectEvent(() => {
    void run();
  });
  useEffect(() => {
    if (initialText.replace(/\s+/g, " ").trim().length < 3) return;
    const t = setTimeout(autoRun, 150);
    return () => clearTimeout(t);
  }, [initialText]);

  /* ---------- edits ---------- */
  function update<K extends DraftField>(k: K, v: BriefDraft[K]) {
    setDraft((d) => ({ ...d, [k]: v }));
    setTouched((t) => (t.includes(k) ? t : [...t, k]));
  }

  function toggle(k: ListField, v: string) {
    const cur = draft[k] as string[];
    let next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (k === "sizes") {
      if (v === INDIVIDUAL_SIZE && next.includes(v)) next = [INDIVIDUAL_SIZE];
      else if (v !== INDIVIDUAL_SIZE) next = next.filter((x) => x !== INDIVIDUAL_SIZE);
      const order = [...ADULT_SIZES, ...KIDS_SIZES];
      next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }
    update(k, next as never);
  }

  function changeCategory(category: string) {
    const kids = category === "Bolalar kiyimi";
    setDraft((d) => ({
      ...d,
      category,
      title: d.title || `${category}${d.quantity > 1 ? ` · ${formatQty(d.quantity)} dona` : ""}`,
      cover: touched.includes("cover") ? d.cover : pickCover(category, d.fabric),
      sizes: touched.includes("sizes")
        ? d.sizes
        : kids && !d.sizes.some((s) => KIDS_SIZES.includes(s))
          ? ["92", "98", "104", "110", "116"]
          : !kids && d.sizes.some((s) => KIDS_SIZES.includes(s))
            ? ["S", "M", "L", "XL"]
            : d.sizes,
    }));
    setTouched((t) => (t.includes("category") ? t : [...t, "category"]));
  }

  function answer(q: BriefQuestion, o: { label: string; value: string }) {
    switch (q.field) {
      case "budget": {
        const [a, b] = o.value.split("-").map(Number);
        if (a && b) {
          update("budgetFrom", a);
          update("budgetTo", b);
          setBudgetRev((v) => v + 1);
        }
        break;
      }
      case "quantity":
        update("quantity", Number(o.value) || 0);
        break;
      case "sampleBy":
        update("sampleBy", o.value === "company" ? "company" : "partner");
        break;
      case "deadline":
        update("deadline", o.value);
        break;
      case "category":
        changeCategory(o.value);
        break;
      case "fabric":
        update("fabric", o.value);
        break;
      case "sizes":
        update(
          "sizes",
          o.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
        break;
      default:
        break;
    }
    setAnswers((a) => ({ ...a, [q.field]: o.label }));
  }

  function addDeliverable(raw: string) {
    const v = raw.replace(/\s+/g, " ").trim().slice(0, 48);
    if (v && !draft.deliverables.includes(v)) update("deliverables", [...draft.deliverables, v]);
    setNewDeliverable("");
  }

  /* ---------- live matches (category, skills and styles drive the score) ---------- */
  const matchKey = `${draft.category}|${draft.skills.join(",")}|${draft.styles.join(",")}`;
  const matchInput = useMemo(
    () => ({ category: draft.category, skills: draft.skills, styles: draft.styles }),
    [draft.category, draft.skills, draft.styles],
  );
  useEffect(() => {
    if (phase !== "review") return;
    let live = true;
    const t = setTimeout(() => {
      previewMatches(matchInput)
        .then((list) => {
          if (live) setMatchState({ key: matchKey, list });
        })
        .catch(() => {});
    }, 260);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [phase, matchKey, matchInput]);
  const matches = matchState?.list ?? null;
  const refreshing = phase === "review" && matchState?.key !== matchKey;

  /* ---------- derived ---------- */
  const isAi = (k: DraftField) => Boolean(parsed?.filled.includes(k)) && !touched.includes(k);
  const budgetEstimated = Boolean(parsed?.estimated.length) && !touched.includes("budgetFrom") && !touched.includes("budgetTo");
  const questions = parsed?.questions ?? [];
  const open = questions.filter((q) => !answers[q.field]);
  const asks = (f: QuestionField) => open.some((q) => q.field === f);
  const problem = phase === "review" ? validateDraft(draft, now) : null;
  const sizePreset = draft.category === "Bolalar kiyimi" ? KIDS_SIZES : ADULT_SIZES;
  const extraSizes = draft.sizes.filter((s) => !sizePreset.includes(s) && s !== INDIVIDUAL_SIZE);
  const seasons = seasonOptions(now, draft.season);
  const steps = ["Yozing", "Tekshiring", "E’lon qiling"];
  const activeStep = phase === "review" ? 1 : 0;

  return (
    <div ref={topRef} className="scroll-mt-24">
      <style>{SCAN_CSS}</style>

      {/* stepper */}
      <ol className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-2 font-mono text-[10.5px] uppercase tracking-[0.08em]" aria-label="Bosqichlar">
        {steps.map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2", i <= activeStep ? "text-ink" : "text-muted")} aria-current={i === activeStep ? "step" : undefined}>
            <span
              className={cn(
                "grid h-6 w-6 place-items-center rounded-full border text-[10px] font-semibold",
                i < activeStep ? "border-ok bg-ok-soft text-ok" : i === activeStep ? "border-ink bg-ink text-sheet" : "border-rule",
              )}
            >
              {i < activeStep ? "✓" : `0${i + 1}`}
            </span>
            {s}
            {i < steps.length - 1 && <span aria-hidden className="h-px w-4 bg-rule sm:w-10" />}
          </li>
        ))}
      </ol>

      {phase !== "review" ? (
        /* ================= Step 1: write ================= */
        <section
          className={cn(
            "rise relative overflow-hidden rounded-3xl border bg-sheet transition",
            phase === "parsing" ? "border-accent/50" : "border-rule focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10",
          )}
        >
          <div className="grid lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="p-5 sm:p-8">
              <label htmlFor="brief-text" className="label flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose" aria-hidden /> Nima kerak? Oddiy tilda yozing
              </label>
              <div className="relative mt-3">
                <textarea
                  id="brief-text"
                  ref={textRef}
                  value={text}
                  maxLength={MAX}
                  rows={4}
                  readOnly={phase === "parsing"}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void run();
                    }
                  }}
                  placeholder="Masalan: bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha…"
                  className="display block min-h-[140px] w-full resize-none bg-transparent text-[23px] italic leading-[1.35] text-ink outline-none placeholder:text-muted/45 sm:min-h-[150px] sm:text-[30px]"
                />
                {phase === "parsing" && (
                  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                    <div className="andoza-scan h-1/4 w-full bg-linear-to-b from-transparent via-accent/15 to-transparent" />
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="label mr-1">Misollar</span>
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    disabled={phase === "parsing"}
                    onClick={() => {
                      setText(ex.text);
                      requestAnimationFrame(() => textRef.current?.focus());
                    }}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full border px-3 text-[12.5px] font-medium transition disabled:opacity-50",
                      text === ex.text ? "border-accent bg-accent-soft text-accent" : "border-rule bg-paper text-ink hover:border-ink/40",
                    )}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
                <p className="font-mono text-[11.5px] text-muted" aria-live="polite">
                  {phase === "parsing" ? (
                    <span className="flex items-center gap-2 text-accent">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" aria-hidden />
                      {LOADING[Math.min(tick, LOADING.length - 1)]}…
                    </span>
                  ) : (
                    <>
                      {text.length}/{MAX}
                      <span className="hidden sm:inline"> · Ctrl + Enter</span>
                    </>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {parsed && phase === "write" && (
                    <Button type="button" variant="ghost" size="lg" onClick={() => setPhase("review")}>
                      Formaga qaytish
                    </Button>
                  )}
                  <Button type="button" size="lg" onClick={() => void run()} disabled={phase === "parsing"} className="min-w-[210px]">
                    {phase === "parsing" ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-sheet/30 border-t-sheet" aria-hidden /> Tahlil qilinmoqda
                      </>
                    ) : (
                      <>✦ AI bilan to‘ldirish</>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <aside className="pattern-paper hidden border-l border-rule p-6 lg:block">
              <p className="label">AI nimani aniqlaydi</p>
              <ul className="mt-4 grid gap-3">
                {WHAT_AI_DOES.map(([k, v], i) => (
                  <li
                    key={k}
                    className={cn("flex items-start gap-3 transition-opacity", phase === "parsing" && tick < i && "opacity-40")}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border font-mono text-[9.5px]",
                        phase === "parsing" && tick >= i ? "border-accent bg-accent text-on-accent" : "border-rule bg-sheet text-muted",
                      )}
                    >
                      {phase === "parsing" && tick >= i ? "✓" : i + 1}
                    </span>
                    <span className="text-[13.5px] leading-snug">
                      <span className="block font-semibold text-ink">{k}</span>
                      <span className="font-mono text-[11.5px] text-muted">{v}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </section>
      ) : (
        /* ================= Step 2: review ================= */
        parsed && (
          <div className="rise grid gap-6">
            <AiSourceChip parsed={parsed} className="-mb-3" />
            <ParsedQuote text={parsedText} parsed={parsed} onEdit={() => setPhase("write")} />

            <ActionForm action={createBrief} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_370px]">
              <input type="hidden" name="rawText" value={parsedText} />
              <input type="hidden" name="aiFilled" value="1" />
              <input type="hidden" name="budgetFrom" value={draft.budgetFrom} />
              <input type="hidden" name="budgetTo" value={draft.budgetTo} />
              {draft.sizes.map((s) => (
                <input key={`sz-${s}`} type="hidden" name="sizes" value={s} />
              ))}
              {draft.deliverables.map((s) => (
                <input key={`dl-${s}`} type="hidden" name="deliverables" value={s} />
              ))}
              {draft.skills.map((s) => (
                <input key={`sk-${s}`} type="hidden" name="skills" value={s} />
              ))}
              {draft.styles.map((s) => (
                <input key={`st-${s}`} type="hidden" name="styles" value={s} />
              ))}

              <div className="grid min-w-0 gap-5">
                {/* clarifying questions */}
                {questions.length > 0 && (
                  <section className={cn("rounded-2xl p-4 transition-colors sm:p-5", open.length ? "bg-rose-soft" : "bg-ok-soft")}>
                    <p className={cn("label", open.length ? "text-rose!" : "text-ok!")}>
                      {open.length ? `AI aniqlashtirmoqchi · ${open.length} ta savol` : "✓ Savollarga javob berildi"}
                    </p>
                    <div className="mt-1 grid gap-1 divide-y divide-ink/10">
                      {questions.map((q) =>
                        answers[q.field] ? (
                          <div key={q.field} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5 text-[14px]">
                            <span className="text-ok" aria-hidden>
                              ✓
                            </span>
                            <span className="text-muted">{QUESTION_SHORT[q.field]}:</span>
                            <b className="font-semibold text-ink">{answers[q.field]}</b>
                            <button
                              type="button"
                              onClick={() => setAnswers((a) => ({ ...a, [q.field]: undefined }))}
                              className="ml-auto text-[12.5px] font-semibold text-accent hover:underline"
                            >
                              o‘zgartirish
                            </button>
                          </div>
                        ) : (
                          <div key={q.field} className="py-3">
                            <p className="text-[15px] font-medium leading-snug text-ink">{q.text}</p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              {q.options.map((o) => (
                                <button
                                  key={o.value}
                                  type="button"
                                  onClick={() => answer(q, o)}
                                  className="inline-flex h-9 items-center rounded-full border border-rose/30 bg-sheet px-3.5 text-[13px] font-semibold text-ink transition hover:border-rose hover:text-rose active:scale-[.98]"
                                >
                                  {o.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  </section>
                )}

                <MatchStrip matches={matches} />

                <Card className="divide-y divide-rule overflow-hidden">
                  {/* 01 basics */}
                  <Section n="01" title="Asosiy">
                    <Labeled htmlFor="b-title" label="Buyurtma nomi" ai={isAi("title")}>
                      <input
                        id="b-title"
                        name="title"
                        value={draft.title}
                        onChange={(e) => update("title", e.target.value)}
                        maxLength={90}
                        placeholder="Masalan: Yozgi ayollar ko‘ylagi · 500 dona"
                        className={field(isAi("title"))}
                      />
                    </Labeled>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Labeled htmlFor="b-category" label="Kategoriya" ai={isAi("category")} ask={asks("category")}>
                        <select id="b-category" name="category" value={draft.category} onChange={(e) => changeCategory(e.target.value)} className={field(isAi("category"))}>
                          <option value="" disabled>
                            Tanlang…
                          </option>
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </Labeled>
                      <Labeled htmlFor="b-season" label="Mavsum" ai={isAi("season")}>
                        <select id="b-season" name="season" value={draft.season} onChange={(e) => update("season", e.target.value)} className={field(isAi("season"))}>
                          {seasons.map((s) => (
                            <option key={s} value={s}>
                              {s} · {SEASON_HINT[s.slice(0, 2)]} 20{s.slice(2)}
                            </option>
                          ))}
                        </select>
                      </Labeled>
                    </div>
                    <Labeled htmlFor="b-fabric" label="Mato" ai={isAi("fabric")} ask={asks("fabric")}>
                      <input
                        id="b-fabric"
                        name="fabric"
                        list="b-fabric-list"
                        value={draft.fabric}
                        onChange={(e) => update("fabric", e.target.value)}
                        maxLength={60}
                        placeholder="Masalan: 100% paxta, poplin"
                        className={field(isAi("fabric"))}
                      />
                      <datalist id="b-fabric-list">
                        {FABRIC_SUGGESTIONS.map((f) => (
                          <option key={f} value={f} />
                        ))}
                      </datalist>
                    </Labeled>
                  </Section>

                  {/* 02 volume & deadline */}
                  <Section n="02" title="Hajm va muddat">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Labeled htmlFor="b-qty" label="Miqdor" ai={isAi("quantity")} ask={asks("quantity")}>
                        <div className="relative">
                          <input
                            id="b-qty"
                            name="quantity"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={1000000}
                            value={draft.quantity || ""}
                            onChange={(e) => update("quantity", Math.max(0, Math.round(Number(e.target.value) || 0)))}
                            placeholder="500"
                            className={cn(field(isAi("quantity")), "pr-14 font-mono")}
                          />
                          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[12px] text-muted">dona</span>
                        </div>
                      </Labeled>
                      <Labeled htmlFor="b-deadline" label="Muddat" ai={isAi("deadline")} ask={asks("deadline")}>
                        <input
                          id="b-deadline"
                          name="deadline"
                          type="date"
                          min={addDaysIso(now, 1)}
                          value={draft.deadline}
                          onChange={(e) => update("deadline", e.target.value)}
                          className={cn(field(isAi("deadline")), "font-mono")}
                        />
                      </Labeled>
                    </div>
                    <Group label="O‘lchamlar" ai={isAi("sizes")} ask={asks("sizes")}>
                      {[...sizePreset, ...extraSizes, INDIVIDUAL_SIZE].map((s) => (
                        <ToggleChip key={s} on={draft.sizes.includes(s)} onClick={() => toggle("sizes", s)} tone="ink" className="font-mono">
                          {s}
                        </ToggleChip>
                      ))}
                    </Group>
                  </Section>

                  {/* 03 deliverables */}
                  <Section n="03" title="Topshiriladigan ishlar" hint="Dizayner nimani topshiradi">
                    <Group label="Ro‘yxat" ai={isAi("deliverables")}>
                      {draft.deliverables.length ? (
                        draft.deliverables.map((d) => (
                          <span key={d} className="inline-flex h-9 items-center gap-1 rounded-full bg-ink pl-3.5 pr-1 text-[13px] font-medium text-sheet">
                            {d}
                            <button
                              type="button"
                              onClick={() => update("deliverables", draft.deliverables.filter((x) => x !== d))}
                              className="grid h-7 w-7 place-items-center rounded-full text-sheet/70 transition hover:bg-sheet/15 hover:text-sheet"
                              aria-label={`${d} — olib tashlash`}
                            >
                              ×
                            </button>
                          </span>
                        ))
                      ) : (
                        <span className="text-[13px] text-muted">Hali ish qo‘shilmagan</span>
                      )}
                    </Group>
                    <div className="flex gap-2">
                      <label htmlFor="b-deliverable" className="sr-only">
                        Yangi ish
                      </label>
                      <input
                        id="b-deliverable"
                        value={newDeliverable}
                        onChange={(e) => setNewDeliverable(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addDeliverable(newDeliverable);
                          }
                        }}
                        maxLength={48}
                        placeholder="Masalan: 2 rang varianti"
                        className={cn(inputClass, "min-w-0")}
                      />
                      <Button type="button" variant="ghost" onClick={() => addDeliverable(newDeliverable)} className="h-[46px] flex-none">
                        Qo‘shish
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DELIVERABLE_SUGGESTIONS.filter((s) => !draft.deliverables.includes(s))
                        .slice(0, 6)
                        .map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => addDeliverable(s)}
                            className="inline-flex h-8 items-center rounded-full border border-dashed border-rule px-3 text-[12.5px] text-muted transition hover:border-ink/40 hover:text-ink"
                          >
                            + {s}
                          </button>
                        ))}
                    </div>
                  </Section>

                  {/* 04 budget */}
                  <Section n="04" title="Byudjet" hint="Pul escrow’da saqlanadi, bosqichlab to‘lanadi">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <Labeled htmlFor="b-budget-from" label="Dan" ai={!budgetEstimated && isAi("budgetFrom")} est={budgetEstimated} ask={asks("budget")}>
                        <MlnInput key={`bf-${budgetRev}`} id="b-budget-from" value={draft.budgetFrom} onChange={(v) => update("budgetFrom", v)} tinted={budgetEstimated || isAi("budgetFrom")} />
                      </Labeled>
                      <Labeled htmlFor="b-budget-to" label="Gacha" ai={!budgetEstimated && isAi("budgetTo")} est={budgetEstimated}>
                        <MlnInput key={`bt-${budgetRev}`} id="b-budget-to" value={draft.budgetTo} onChange={(v) => update("budgetTo", v)} tinted={budgetEstimated || isAi("budgetTo")} />
                      </Labeled>
                    </div>
                    {budgetEstimated && (
                      <p className="-mt-1 text-[12.5px] text-warn">Matnda byudjet yo‘q edi. Bu bozor bahosi: ish turlari va kategoriya bo‘yicha hisoblandi.</p>
                    )}
                  </Section>

                  {/* 05 who */}
                  <Section n="05" title="Kim kerak" hint="Moslik shu bo‘yicha hisoblanadi">
                    <Group label="Ko‘nikmalar" ai={isAi("skills")}>
                      {SKILL_KEYS.map((s: Skill) => (
                        <ToggleChip key={s} on={draft.skills.includes(s)} onClick={() => toggle("skills", s)}>
                          {SKILL_LABEL[s]}
                        </ToggleChip>
                      ))}
                    </Group>
                    <Group label="Uslub" ai={isAi("styles")}>
                      {STYLE_KEYS.map((s: Style) => (
                        <ToggleChip key={s} on={draft.styles.includes(s)} onClick={() => toggle("styles", s)}>
                          {STYLE_LABEL[s]}
                        </ToggleChip>
                      ))}
                    </Group>
                  </Section>

                  {/* 06 sample */}
                  <Section n="06" title="Namuna">
                    <fieldset className={cn("grid gap-2 rounded-2xl sm:grid-cols-2", asks("sampleBy") && "ring-2 ring-rose/40 ring-offset-4 ring-offset-sheet")}>
                      <legend className="label mb-2 flex items-center gap-2">
                        Namunani kim tikadi?
                        {isAi("sampleBy") && <AiBadge />}
                        {asks("sampleBy") && <span className="text-rose normal-case tracking-normal">● savol</span>}
                      </legend>
                      {(
                        [
                          ["company", "O‘z sexim", "Namunani o‘zimiz tikamiz, dizayner andoza va tech pack beradi."],
                          ["partner", "ANDOZA hamkor sexi", "Hamkor sex tikadi, dizayner jarayonni nazorat qiladi."],
                        ] as const
                      ).map(([v, t, d]) => (
                        <label key={v} className="cursor-pointer">
                          <input
                            type="radio"
                            name="sampleBy"
                            value={v}
                            checked={draft.sampleBy === v}
                            onChange={() => {
                              update("sampleBy", v);
                              setAnswers((a) => ({ ...a, sampleBy: t }));
                            }}
                            className="peer sr-only"
                          />
                          <span className="block h-full rounded-2xl border border-rule bg-paper p-4 transition peer-checked:border-ink peer-checked:bg-sheet peer-checked:shadow-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                            <span className="flex items-center justify-between gap-2 text-[14.5px] font-semibold text-ink">
                              {t}
                              <span
                                aria-hidden
                                className={cn(
                                  "grid h-5 w-5 place-items-center rounded-full border text-[10px]",
                                  draft.sampleBy === v ? "border-ink bg-ink text-sheet" : "border-rule",
                                )}
                              >
                                {draft.sampleBy === v ? "✓" : ""}
                              </span>
                            </span>
                            <span className="mt-1 block text-[12.5px] leading-snug text-muted">{d}</span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  </Section>

                  {/* 07 IP owner */}
                  <Section n="07" title="Mualliflik huquqi" hint="Shartnomaga yoziladi">
                    <fieldset className="grid gap-2 sm:grid-cols-2">
                      <legend className="label mb-2 flex items-center gap-2">
                        Dizayn kimga tegishli bo‘ladi?
                        {isAi("ipOwner") && <AiBadge />}
                      </legend>
                      {(
                        [
                          ["buyurtmachi", "Buyurtmachiga o‘tadi"],
                          ["dizayner", "Dizaynerda qoladi"],
                        ] as const
                      ).map(([v, t]) => (
                        <label key={v} className="cursor-pointer">
                          <input
                            type="radio"
                            name="ipOwner"
                            value={v}
                            checked={draft.ipOwner === v}
                            onChange={() => update("ipOwner", v)}
                            className="peer sr-only"
                          />
                          <span className="block h-full rounded-2xl border border-rule bg-paper p-4 transition peer-checked:border-ink peer-checked:bg-sheet peer-checked:shadow-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                            <span className="flex items-center justify-between gap-2 text-[14.5px] font-semibold text-ink">
                              {t}
                              <span
                                aria-hidden
                                className={cn(
                                  "grid h-5 w-5 place-items-center rounded-full border text-[10px]",
                                  draft.ipOwner === v ? "border-ink bg-ink text-sheet" : "border-rule",
                                )}
                              >
                                {draft.ipOwner === v ? "✓" : ""}
                              </span>
                            </span>
                            <span className="mt-1 block text-[12.5px] leading-snug text-muted">{IP_OWNER_LABEL[v]}</span>
                          </span>
                        </label>
                      ))}
                    </fieldset>
                    <p className="-mt-1 text-[12.5px] leading-snug text-muted">
                      Har bir topshirilgan fayl mualliflik muhri bilan saqlanadi, shuning uchun kelishuv keyin bahs bo‘lmaydi.
                    </p>
                  </Section>

                  {/* 08 cover */}
                  <Section n="08" title="Muqova" hint="Buyurtma kartasidagi rasm">
                    <fieldset>
                      <legend className="sr-only">Muqova tanlang</legend>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                        {COVER_OPTIONS.map((c) => (
                          <label key={c} className="cursor-pointer">
                            <input
                              type="radio"
                              name="cover"
                              value={c}
                              checked={draft.cover === c}
                              onChange={() => update("cover", c)}
                              className="peer sr-only"
                            />
                            <Art
                              variant={c}
                              className="aspect-square rounded-xl ring-offset-2 ring-offset-sheet transition peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
                            />
                            <span className="mt-1 block truncate text-center font-mono text-[10px] text-muted">{COVER_LABEL[c]}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </Section>

                  {/* publish */}
                  <div className="grid gap-3 bg-paper p-5 sm:flex sm:items-center sm:justify-between sm:p-6">
                    <p className={cn("text-[13px] leading-snug", problem ? "text-rose" : "text-muted")}>
                      {problem ?? "Tayyor. E’lon qilingach, eng mos 3 dizaynerga darhol xabar boradi."}
                    </p>
                    <SubmitButton size="lg" pendingText="E’lon qilinmoqda…" className="w-full sm:w-auto">
                      Buyurtmani e’lon qilish →
                    </SubmitButton>
                  </div>
                </Card>
              </div>

              {/* live previews */}
              <aside className="grid gap-4 lg:sticky lg:top-24">
                <div>
                  <p className="label mb-2">Dizaynerlar shunday ko‘radi</p>
                  <BriefPreview draft={draft} companyName={companyName} now={now} />
                </div>
                <MatchList matches={matches} refreshing={refreshing || !matches} />
                <div className="hidden lg:block">
                  <SubmitButton size="lg" pendingText="E’lon qilinmoqda…" className="w-full">
                    Buyurtmani e’lon qilish →
                  </SubmitButton>
                </div>
              </aside>
            </ActionForm>
          </div>
        )
      )}
    </div>
  );
}

/* ---------------- small form pieces ---------------- */

function field(ai: boolean) {
  return cn(inputClass, ai && "border-accent/35 bg-accent-soft/40");
}

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 p-5 sm:p-6">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-[11px] text-muted">{n}</span>
        <h2 className="display text-[22px] leading-none">{title}</h2>
        {hint && <span className="text-[12px] text-muted sm:ml-auto">{hint}</span>}
      </header>
      {children}
    </section>
  );
}

function Marks({ ai, est, ask }: { ai?: boolean; est?: boolean; ask?: boolean }) {
  return (
    <>
      {ai && <AiBadge />}
      {est && (
        <span className="inline-flex h-[18px] items-center rounded-full bg-warn-soft px-1.5 font-mono text-[9.5px] font-semibold normal-case tracking-[0.04em] text-warn">
          taxminiy
        </span>
      )}
      {ask && <span className="font-mono text-[10px] normal-case tracking-normal text-rose">● savol</span>}
    </>
  );
}

function Labeled({ htmlFor, label, ai, est, ask, children }: { htmlFor: string; label: string; ai?: boolean; est?: boolean; ask?: boolean; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="label flex min-h-[18px] items-center gap-2">
        {label}
        <Marks ai={ai} est={est} ask={ask} />
      </label>
      {children}
    </div>
  );
}

function Group({ label, ai, ask, children }: { label: string; ai?: boolean; ask?: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      <p className="label flex min-h-[18px] items-center gap-2">
        {label}
        <Marks ai={ai} ask={ask} />
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function MlnInput({ id, value, onChange, tinted }: { id: string; value: number; onChange: (v: number) => void; tinted: boolean }) {
  const shown = value ? String(Math.round(value / 100_000) / 10).replace(".", ",") : "";
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="decimal"
        defaultValue={shown}
        onChange={(e) => {
          const n = Number(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""));
          onChange(Number.isFinite(n) ? Math.round(n * 1_000_000) : 0);
        }}
        placeholder="0"
        className={cn(field(tinted), "pr-20 font-mono")}
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[12px] text-muted">mln so‘m</span>
    </div>
  );
}
