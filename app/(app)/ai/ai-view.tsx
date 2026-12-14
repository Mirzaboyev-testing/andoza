"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AI_LIMITS, type AiError, type AiHealth, type AiTechpackResponse, type TechPack } from "@/lib/ai/contract";
import { aiError, aiTechpack, getHealth } from "@/lib/ai/client";
import { useUser } from "@/lib/session";
import { photoFocus, photoUrl } from "@/lib/photos";
import { cn, slugify } from "@/lib/format";
import { Button, ButtonLink, Card, Chip, PageHeader, inputClass } from "@/components/ui/primitives";
import { Icon } from "@/components/shell/icons";
import { useAiMode } from "@/components/ai/use-ai-mode";
import { DemoKeyForm } from "@/components/ai/demo-key-form";
import { TechpackSheet } from "@/components/ai/techpack-sheet";
import { AI_POM_KEY } from "@/lib/grading";

// /ai — AI studiya: sketch or photo → tech pack draft (Gemini vision).
// Works for both roles; customers can turn the result into a Smart Brief in one click.

const MAX_UPLOAD = 10 * 1024 * 1024;

const SAMPLES = [
  { name: "kimono-sketch", label: "Kimono eskizi", short: "Kimono" },
  { name: "spring-sketch", label: "Bahorgi eskiz", short: "Eskiz" },
  { name: "terracotta-dress", label: "Terrakota ko‘ylak", short: "Ko‘ylak" },
  { name: "suzani-hoodie", label: "Suzana naqshli hudi", short: "Hudi" },
];

const STEPS = ["Rasm kichraytirilmoqda", "Gemini tahlil qilmoqda", "Tech pack tuzilmoqda"];

const OUTPUTS = [
  ["Kiyim turi va siluet", "kategoriya, mavsum, uslub"],
  ["Mato va ranglar", "asosiy mato, muqobil, hex"],
  ["POM jadvali", "M o‘lcham, sm, dopusk"],
  ["BOM va tikish", "furnitura, ketma-ketlik"],
];

const ERROR_TITLE: Record<AiError["error"], string> = {
  bad_request: "Rasm qabul qilinmadi.",
  too_large: "Fayl katta.",
  forbidden_origin: "Ruxsat yo‘q.",
  rate_limited: "Limit.",
  not_configured: "AI ulanmagan.",
  upstream: "AI xatosi.",
  timeout: "Vaqt tugadi.",
};

const SCAN_CSS = `@keyframes andoza-ai-scan{0%{transform:translateY(-120%)}100%{transform:translateY(520%)}}
.andoza-ai-scan{animation:andoza-ai-scan 1.6s cubic-bezier(.45,0,.55,1) infinite}
@media (prefers-reduced-motion: reduce){.andoza-ai-scan{animation:none;opacity:0}}`;

type Picked = { file: Blob; url: string; name: string };
type Done = { res: AiTechpackResponse; image: string; note: string; createdAt: string };

const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** One Uzbek sentence for the Smart Brief (`/briefs/new?text=`), built from the tech pack. */
export function briefSentence(tp: TechPack, note: string): string {
  const garment = lowerFirst(tp.garment || tp.category || "kiyim");
  const withCat = tp.category && !garment.toLowerCase().includes(tp.category.toLowerCase()) ? `${garment} (${lowerFirst(tp.category)})` : garment;
  const parts = [`Bizga ${withCat} kerak`];
  if (tp.fabric.main) parts.push(`mato: ${lowerFirst(tp.fabric.main)}`);
  if (tp.season) parts.push(`mavsum ${tp.season}`);
  const n = note.replace(/\s+/g, " ").replace(/[.!;\s]+$/, "").trim();
  if (n) parts.push(n);
  let s = parts.join(", ");
  if (tp.deliverables.length) s += `; kerakli ishlar: ${tp.deliverables.map(lowerFirst).join(", ")}`;
  return `${s}.`.slice(0, 600);
}

function downloadJson(d: Done) {
  const tp = d.res.techpack;
  const data = {
    source: "ANDOZA · AI studiya",
    createdAt: d.createdAt,
    model: d.res.model,
    ms: d.res.ms,
    usage: d.res.usage ?? null,
    mock: Boolean(d.res.mock),
    note: d.note || null,
    techpack: tp,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `andoza-techpack-${slugify(tp.garment || tp.category || "qoralama") || "qoralama"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function AiView() {
  const user = useUser();
  const mode = useAiMode();
  const uid = useId();
  const [health, setHealth] = useState<AiHealth | AiError | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<AiError | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sampleBusy, setSampleBusy] = useState<string | null>(null);

  const urls = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const stepTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const resultRef = useRef<HTMLDivElement>(null);

  /* proxy health, once per mode */
  useEffect(() => {
    if (mode !== "proxy") return;
    const ac = new AbortController();
    getHealth({ signal: ac.signal }).then((h) => {
      if (!ac.signal.aborted) setHealth(h);
    });
    return () => ac.abort();
  }, [mode]);

  /* cleanup: cancel a running request, free preview URLs */
  useEffect(() => {
    const set = urls.current;
    return () => {
      abortRef.current?.abort();
      clearTimeout(stepTimer.current);
      set.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  function choose(file: File) {
    if (file.type && !file.type.startsWith("image/")) {
      setError(aiError("bad_request", "Faqat rasm yuklang: JPG, PNG yoki WebP."));
      return;
    }
    if (file.size > MAX_UPLOAD) {
      setError(aiError("too_large", "Rasm 10 MB dan katta. Kichikroq rasm tanlang."));
      return;
    }
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    setPicked({ file, url, name: file.name || "rasm" });
    setError(null);
  }

  async function analyze(target: Picked | null = picked) {
    if (!target) {
      setError(aiError("bad_request", "Avval rasm tanlang yoki namunalardan birini bosing."));
      return;
    }
    if (mode === "off") {
      setError(aiError("not_configured", "Tahlil uchun AI kerak: yuqoridagi demo kalit formasi orqali ulang."));
      return;
    }
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    clearTimeout(stepTimer.current);
    setBusy(true);
    setStep(0);
    setError(null);
    const noteNow = note.trim();
    const res = await aiTechpack(target.file, noteNow, {
      signal: ac.signal,
      onStep: (s) => {
        if (s !== "analyze") return;
        setStep(1);
        stepTimer.current = setTimeout(() => setStep(2), 3500);
      },
    });
    clearTimeout(stepTimer.current);
    if (abortRef.current !== ac) return; // superseded or unmounted
    abortRef.current = null;
    setBusy(false);
    if (!res.ok) {
      setError(res);
      return;
    }
    setDone({ res, image: target.url, note: noteNow, createdAt: new Date().toISOString() });
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function trySample(s: (typeof SAMPLES)[number]) {
    if (busy || sampleBusy) return;
    setSampleBusy(s.name);
    setError(null);
    let p: Picked | null = null;
    try {
      const url = photoUrl(s.name);
      const r = await fetch(url);
      if (!r.ok) throw new Error(String(r.status));
      p = { file: await r.blob(), url, name: `${s.name}.jpg` };
      setPicked(p);
    } catch {
      setError(aiError("upstream", "Namuna rasmni yuklab bo‘lmadi. Sahifani yangilab ko‘ring."));
    } finally {
      setSampleBusy(null);
    }
    if (p) await analyze(p);
  }

  /* status chip */
  const status: { tone: "ok" | "accent" | "warn" | "outline"; text: string; hint?: string } =
    mode === "browser-key"
      ? { tone: "accent", text: "Demo kalit (shu brauzer)" }
      : mode === "off"
        ? { tone: "warn", text: "AI ulanmagan" }
        : health === null
          ? { tone: "outline", text: "Gemini tekshirilmoqda…" }
          : health.ok && (health.configured || health.mock)
            ? { tone: "ok", text: health.mock ? "Gemini ulangan · mock" : "Gemini ulangan", hint: health.model }
            : { tone: "warn", text: "AI ulanmagan", hint: health.ok ? "proksida kalit yo‘q" : "proksi javob bermadi" };

  const tp = done?.res.techpack;
  const router = useRouter();
  /** Hand the POM rows to /grading (it reads and clears the sessionStorage key). */
  function openGrading(t: TechPack) {
    const rows = t.pom.filter((r) => typeof r.m === "number").map((r) => ({ code: r.code, name: r.name, m: r.m }));
    try {
      sessionStorage.setItem(AI_POM_KEY, JSON.stringify(rows));
    } catch {
      /* storage blocked: /grading opens with its preset instead */
    }
    router.push("/grading");
  }
  const sentence = done && tp ? briefSentence(tp, done.note) : "";
  const retryable = error && !["not_configured", "bad_request", "too_large"].includes(error.error);

  return (
    <div className="rise">
      <style>{SCAN_CSS}</style>
      <PageHeader
        eyebrow="AI studiya · Gemini vision"
        title={
          <>
            Eskiz yoki fotodan <em className="italic text-accent">tech pack qoralamasi</em>
          </>
        }
        description="Rasm yuklang: AI kiyimni taniydi, mato va ranglarni, zona bo‘yicha detallarni, o‘lchov nuqtalari (POM), materiallar (BOM) va tikish ketma-ketligini yozadi. Siz tekshirasiz va bir bosishda buyurtma yoki PDF qilasiz."
        actions={
          <div className="flex flex-wrap items-center gap-2" role="status" aria-label="AI holati">
            <Chip tone={status.tone}>
              <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", status.tone === "ok" ? "bg-ok" : status.tone === "warn" ? "bg-warn" : "bg-accent")} />
              {status.text}
            </Chip>
            {status.hint && <span className="font-mono text-[11px] text-muted">{status.hint}</span>}
          </div>
        }
      />

      {/* AI off: explain + demo key */}
      {mode === "off" && (
        <Card className="ai-noprint mb-6 grid gap-5 p-5 sm:p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)] xl:gap-8">
          <div>
            <p className="label text-warn!">AI ulanmagan</p>
            <p className="display mt-1.5 text-[22px] leading-snug">Bu nusxada AI proksi sozlanmagan.</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Tech pack uchun Gemini kerak: u rasmni ko‘radi va POM, BOM, tikish ketma-ketligini yozadi. Haqiqiy o‘rnatishda kalit serverdagi proksida
              turadi. Hozir sinash uchun demo kalitni shu brauzerga qo‘yish mumkin. Aqlli buyurtma esa AI’siz ham offline parser bilan ishlaydi.
            </p>
          </div>
          <DemoKeyForm active={false} />
        </Card>
      )}
      {mode === "browser-key" && (
        <Card className="ai-noprint mb-6 px-5 py-3.5 sm:px-6">
          <DemoKeyForm active />
        </Card>
      )}

      {/* input */}
      <section className="ai-noprint grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start" aria-label="Rasm va izoh">
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f && !busy) choose(f);
          }}
          className={cn(
            "overflow-hidden rounded-3xl border bg-sheet transition",
            dragging ? "border-accent ring-4 ring-accent/10" : busy ? "border-accent/50" : "border-rule",
          )}
        >
          <div className="grid md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
            {/* image */}
            <div className="relative border-b border-rule md:border-b-0 md:border-r">
              {picked ? (
                <div className="relative bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={picked.url} alt={`Tanlangan rasm: ${picked.name}`} className="h-[300px] w-full object-contain md:h-[360px]" />
                  {busy && (
                    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
                      <div className="andoza-ai-scan h-1/4 w-full bg-linear-to-b from-transparent via-accent/20 to-transparent" />
                    </div>
                  )}
                  <div className="absolute inset-x-3 bottom-3 flex flex-wrap justify-between gap-2">
                    <label
                      htmlFor={`${uid}-file`}
                      className={cn(
                        "inline-flex h-8 cursor-pointer items-center rounded-full border border-rule bg-sheet/95 px-3 text-[12.5px] font-semibold text-ink shadow-soft transition hover:border-ink/40",
                        busy && "pointer-events-none opacity-50",
                      )}
                    >
                      Almashtirish
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setPicked(null);
                        setError(null);
                      }}
                      className="inline-flex h-8 items-center rounded-full border border-rule bg-sheet/95 px-3 text-[12.5px] font-medium text-muted shadow-soft transition hover:text-rose disabled:opacity-50"
                    >
                      Olib tashlash
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor={`${uid}-file`}
                  className={cn(
                    "pattern-paper flex h-[260px] cursor-pointer flex-col items-center justify-center gap-3 p-6 text-center md:h-[360px]",
                    dragging && "bg-accent-soft",
                  )}
                >
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-rule bg-sheet text-accent">
                    <Icon name="plus" size={20} />
                  </span>
                  <span className="display text-[20px] leading-tight">
                    Eskiz yoki fotoni
                    <br /> shu yerga tashlang
                  </span>
                  <span className="text-[13px] text-muted">yoki bosib tanlang · JPG, PNG, WebP · 10 MB gacha</span>
                </label>
              )}
              <input
                id={`${uid}-file`}
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) choose(f);
                  e.target.value = "";
                }}
              />
              <input
                id={`${uid}-camera`}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) choose(f);
                  e.target.value = "";
                }}
              />
            </div>

            {/* note + run */}
            <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-7">
              <label
                htmlFor={`${uid}-camera`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-rule bg-paper px-4 text-[13.5px] font-semibold text-ink md:hidden"
              >
                <Icon name="portfolio" size={16} /> Kamerada suratga olish
              </label>
              <div>
                <label htmlFor={`${uid}-note`} className="label flex items-center gap-2">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-rose" aria-hidden /> Izoh (ixtiyoriy)
                </label>
                <textarea
                  id={`${uid}-note`}
                  value={note}
                  maxLength={AI_LIMITS.noteMax}
                  rows={3}
                  readOnly={busy}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Masalan: 500 dona, yozgi, paxtadan. Yoqasi stoyka bo‘lsin."
                  className={cn(inputClass, "mt-2 resize-none")}
                />
                <p className="mt-1 text-right font-mono text-[11px] text-muted">
                  {note.length}/{AI_LIMITS.noteMax}
                </p>
              </div>

              <ol className="grid gap-2" aria-label="Tahlil bosqichlari">
                {STEPS.map((s, i) => {
                  const state = !busy ? "idle" : i < step ? "done" : i === step ? "now" : "next";
                  return (
                    <li
                      key={s}
                      className={cn("flex items-center gap-3 text-[13.5px] transition-opacity", state === "next" && "opacity-45")}
                      aria-current={state === "now" ? "step" : undefined}
                    >
                      <span
                        className={cn(
                          "grid h-5 w-5 flex-none place-items-center rounded-full border font-mono text-[9.5px]",
                          state === "done"
                            ? "border-ok bg-ok-soft text-ok"
                            : state === "now"
                              ? "border-accent bg-accent text-on-accent"
                              : "border-rule bg-sheet text-muted",
                        )}
                      >
                        {state === "done" ? "✓" : i + 1}
                      </span>
                      <span className={cn(state === "now" ? "font-semibold text-ink" : "text-muted")}>{s}</span>
                      {state === "now" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden />}
                    </li>
                  );
                })}
              </ol>

              {error && (
                <div role="alert" className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose/30 bg-rose-soft px-4 py-3">
                  <p className="min-w-0 flex-1 basis-48 text-[13.5px] leading-snug text-ink">
                    <span className="font-semibold text-rose">{ERROR_TITLE[error.error]}</span> {error.message}
                    {error.retryAfter ? ` ${error.retryAfter} soniyadan keyin urinib ko‘ring.` : ""}
                  </p>
                  {retryable && picked && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => void analyze()}>
                      Qayta urinish
                    </Button>
                  )}
                </div>
              )}

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
                <p className="min-w-0 truncate font-mono text-[11.5px] text-muted" aria-live="polite">
                  {busy ? `${STEPS[step]}…` : picked ? picked.name : "Rasm tanlanmagan"}
                </p>
                <Button type="button" size="lg" onClick={() => void analyze()} disabled={busy} className="w-full sm:w-auto sm:min-w-[200px]">
                  {busy ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-sheet/30 border-t-sheet" aria-hidden /> Tahlil qilinmoqda
                    </>
                  ) : (
                    <>✦ Tahlil qilish</>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <aside className="grid gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-1" aria-label="Namunalar">
          <Card className="p-5">
            <p className="label">Namuna bilan sinash</p>
            <p className="mt-1 text-[13px] text-muted">Bir bosish: rasm yuklanadi va tahlil boshlanadi.</p>
            <div className="mt-3 grid grid-cols-4 gap-2 xl:grid-cols-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  disabled={busy || Boolean(sampleBusy)}
                  onClick={() => void trySample(s)}
                  aria-label={`Namuna: ${s.label}`}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border text-left transition disabled:cursor-not-allowed",
                    picked?.url === photoUrl(s.name) ? "border-accent ring-2 ring-accent/20" : "border-rule hover:border-ink/40",
                    (busy || sampleBusy) && picked?.url !== photoUrl(s.name) && "opacity-60",
                  )}
                >
                  <span className="art art-photo art-shade aspect-[3/4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl(s.name)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      style={{ objectPosition: photoFocus(s.name) }}
                    />
                    <span className="art-caption truncate text-[11px]!">{sampleBusy === s.name ? "…" : s.short}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>
          <Card className="pattern-paper hidden p-5 lg:block">
            <p className="label">AI nimani chiqaradi</p>
            <ul className="mt-3 grid gap-2.5">
              {OUTPUTS.map(([k, v], i) => (
                <li key={k} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full border border-rule bg-sheet font-mono text-[9.5px] text-muted">
                    {i + 1}
                  </span>
                  <span className="text-[13.5px] leading-snug">
                    <span className="block font-semibold text-ink">{k}</span>
                    <span className="font-mono text-[11.5px] text-muted">{v}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </section>

      {/* result */}
      {done && tp && (
        <div ref={resultRef} className="mt-10 grid scroll-mt-24 gap-4">
          <div className="ai-noprint flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="label">Natija</p>
              <h2 className="display mt-1 text-[26px] leading-tight">Tech pack qoralamasi tayyor</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {user.role === "company" && tp.isGarment && (
                <ButtonLink href={`/briefs/new?text=${encodeURIComponent(sentence)}`} variant="accent">
                  ✦ Buyurtma yaratish
                </ButtonLink>
              )}
              {tp.isGarment && tp.pom.some((r) => typeof r.m === "number") && (
                <Button type="button" variant="ghost" onClick={() => openGrading(tp)}>
                  Grading jadvaliga →
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={() => window.print()}>
                Chop etish / PDF
              </Button>
              <Button type="button" variant="ghost" onClick={() => downloadJson(done)}>
                JSON yuklab olish
              </Button>
            </div>
          </div>
          {user.role === "company" && tp.isGarment && (
            <p className="ai-noprint text-[13px] text-muted">
              Buyurtma matni: <span className="italic text-ink">«{sentence}»</span>
            </p>
          )}
          <TechpackSheet tp={tp} meta={done.res} image={done.image} note={done.note} createdAt={done.createdAt} />
          {user.role === "designer" && (
            <p className="ai-noprint text-[13px] text-muted">
              Qoralamani PDF qilib buyurtmachiga yuboring yoki{" "}
              <Link href="/briefs" className="font-semibold text-accent underline-offset-4 hover:underline">
                sizga mos buyurtmalar
              </Link>
              ni ko‘ring.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
