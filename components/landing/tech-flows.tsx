import type { ReactNode } from "react";
import { cn, som } from "@/lib/format";
import { AUTO_RELEASE_HOURS, REDUCED_FEE_PCT, STANDARD_FEE_PCT, splitPayout } from "@/lib/rules";
import { MILESTONE_STATUS_LABEL, splitTotal } from "@/components/deal/plan";

// Input → processing → output diagrams for /texnologiya. Plain HTML/CSS on the design
// tokens, so they follow the light and dark theme and reflow to a column on phones.

type Kind = "in" | "proxy" | "ai" | "rule" | "data" | "out";

const KIND: Record<Kind, { label: string; box: string; tag: string }> = {
  in: { label: "Kirish", box: "border-rule bg-paper", tag: "text-muted" },
  proxy: { label: "Proxy", box: "border-dashed border-ink/40 bg-paper", tag: "text-muted" },
  ai: { label: "✦ AI", box: "border-accent/50 bg-accent-soft", tag: "text-accent" },
  rule: { label: "Qoida · deterministik", box: "border-ok/50 bg-ok-soft", tag: "text-ok" },
  data: { label: "Oraliq natija", box: "border-rule bg-sheet", tag: "text-muted" },
  out: { label: "Natija", box: "border-ink bg-ink text-sheet", tag: "opacity-70" },
};

export type FlowNode = { kind: Kind; title: string; body: ReactNode; meta?: string; grow?: number };

/** ↓ while the diagram is a column, → once it is a row (lg for the pipelines; the escrow block always stays a column). */
const ARROW_BP = {
  lg: { box: "lg:h-auto lg:w-4", down: "lg:hidden", right: "hidden lg:inline" },
  never: { box: "", down: "", right: "hidden" },
} as const;

function Arrow({ bp = "lg" }: { bp?: keyof typeof ARROW_BP }) {
  const c = ARROW_BP[bp];
  return (
    <span aria-hidden className={cn("grid h-5 shrink-0 place-items-center font-mono text-[14px] text-muted", c.box)}>
      <span className={c.down}>↓</span>
      <span className={c.right}>→</span>
    </span>
  );
}

export function Flow({ nodes, label }: { nodes: FlowNode[]; label: string }) {
  return (
    <ol aria-label={label} className="flex flex-col gap-1 lg:flex-row lg:items-stretch">
      {nodes.map((n, i) => {
        const k = KIND[n.kind];
        return (
          <li key={n.title} className="contents">
            {i > 0 && <Arrow />}
            <div className={cn("grid min-w-0 content-start gap-1.5 rounded-xl border p-3.5 lg:basis-0", k.box)} style={{ flexGrow: n.grow ?? 1 }}>
              <p className={cn("font-mono text-[10px] font-semibold uppercase tracking-[0.09em]", k.tag)}>{k.label}</p>
              <p className="text-[14.5px] font-semibold leading-snug">{n.title}</p>
              <div className={cn("grid gap-1.5 text-[12.5px] leading-snug", n.kind === "out" ? "opacity-80" : "text-muted")}>{n.body}</div>
              {n.meta && <p className={cn("mt-auto pt-1 font-mono text-[10.5px]", n.kind === "out" ? "opacity-70" : "text-muted")}>{n.meta}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Tags({ items, tone = "default" }: { items: string[]; tone?: "default" | "out" }) {
  return (
    <span className="flex flex-wrap gap-1">
      {items.map((t) => (
        <span
          key={t}
          className={cn(
            "rounded-md px-1.5 py-0.5 font-mono text-[10.5px] leading-tight",
            tone === "out" ? "bg-sheet/15" : "border border-rule bg-sheet text-ink",
          )}
        >
          {t}
        </span>
      ))}
    </span>
  );
}

/** 40 / 25 / 20 / 15 stacked bar (the weights of lib/match.ts). */
function MatchBar() {
  const parts = [
    { pct: 40, t: "ko‘nikma", c: "bg-ok" },
    { pct: 25, t: "uslub", c: "bg-ok/70" },
    { pct: 20, t: "reyting", c: "bg-ok/45" },
    { pct: 15, t: "tajriba", c: "bg-ok/25" },
  ];
  return (
    <span className="grid gap-1">
      <span className="flex h-2.5 overflow-hidden rounded-full" role="img" aria-label="Moslik: 40% ko‘nikma, 25% uslub, 20% reyting, 15% tajriba">
        {parts.map((p) => (
          <span key={p.t} className={p.c} style={{ width: `${p.pct}%` }} />
        ))}
      </span>
      <span className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-x-2 font-mono text-[10.5px] text-ink">
        {parts.map((p) => (
          <span key={p.t} className="whitespace-nowrap">
            {p.pct}% {p.t}
          </span>
        ))}
      </span>
    </span>
  );
}

export type TopMatch = { name: string; score: number; reason?: string };

/** Flow A. `top` is the live best match for the seed's 500-piece dress order (if the demo data has it). */
export function briefFlow(top?: TopMatch): FlowNode[] {
  return [
    {
      kind: "in",
      title: "Bir jumla",
      body: <span className="italic text-ink">«Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.»</span>,
      meta: "matn ≤ 1 200 belgi",
    },
    {
      kind: "ai",
      title: "Gemini · JSON schema",
      body: (
        <>
          <span>Matndan maydonlarni ajratadi, javob qat’iy sxemada qaytadi.</span>
          <span className="border-t border-dashed border-accent/40 pt-1.5">
            <b className="font-semibold text-ink">yoki</b> offline o‘zbekcha parser: kalitsiz, ~1 ms. AI ishlamasa ham demo to‘xtamaydi.
          </span>
        </>
      ),
      meta: "matn tahlili",
    },
    {
      kind: "data",
      title: "Maydonlar + savollar",
      body: (
        <>
          <Tags items={["Ayollar ko‘ylagi", "SS27", "100% paxta, poplin", "500 dona", "S–XL", "31-may"]} />
          <span>«Namunani kim tikadi?» · «Byudjet ko‘rsatilmagan. Bozor bahosi 7–10 mln so‘m»</span>
        </>
      ),
      meta: "buyurtmachi tahrirlaydi",
      grow: 1.2,
    },
    {
      kind: "rule",
      title: "Moslik formulasi",
      body: <MatchBar />,
      meta: "lib/match.ts",
    },
    {
      kind: "out",
      title: "Top dizaynerlar",
      body: (
        <>
          <span>Moslik foizi va sabablari bilan{top ? ", masalan:" : "."}</span>
          {top && (
            <span className="font-mono text-[11px]">
              {top.score}% · {top.name}
              {top.reason ? ` · ${top.reason}` : ""}
            </span>
          )}
        </>
      ),
      meta: "har ball tushuntiriladi",
    },
  ];
}

export const TECHPACK_FLOW: FlowNode[] = [
  {
    kind: "in",
    title: "Eskiz yoki kiyim fotosi",
    body: <span>Dizayner rasm va izoh yuklaydi. Brauzer rasmni ≤ 1024 px JPEG qilib kichraytiradi.</span>,
    meta: "JPG · PNG",
  },
  {
    kind: "proxy",
    title: "Cloudflare Worker",
    body: (
      <ul className="grid gap-0.5">
        <li>API kalit faqat shu yerda (secret)</li>
        <li>origin tekshiruvi: faqat ANDOZA sayti</li>
        <li>hajm limiti, IP bo‘yicha 12 so‘rov/daqiqa</li>
        <li>rasm va matn log qilinmaydi</li>
      </ul>
    ),
    meta: "statik saytda kalit yashirinmaydi",
    grow: 1.15,
  },
  {
    kind: "ai",
    title: "Gemini 3.1 Flash-Lite · vision",
    body: <span>Kiyim turi, siluet, mato, ranglar (hex), zona bo‘yicha detallar, POM va BOM.</span>,
    meta: "rasm tahlili",
  },
  {
    kind: "rule",
    title: "Javob tekshiruvi",
    body: <span>Enum, son va uzunlik tekshiriladi. Sxemaga mos kelmagan maydon tashlanadi.</span>,
    meta: "Worker ichida",
  },
  {
    kind: "out",
    title: "Tech pack qoralamasi",
    body: (
      <>
        <Tags tone="out" items={["POM · M, sm", "BOM", "detallar", "tikish ketma-ketligi"]} />
        <span>→ bir bosishda buyurtma yoki grading uchun asos.</span>
      </>
    ),
    meta: "texnolog tasdiqlaydi",
    grow: 1.1,
  },
];

/* ---------------- escrow state machine ---------------- */

const DEAL_TOTAL = 8_500_000;

function State({ code, label, tone, children }: { code: string; label: string; tone: "muted" | "accent" | "ok"; children: ReactNode }) {
  const ring = { muted: "border-rule bg-paper", accent: "border-accent/60 bg-accent-soft", ok: "border-ok/60 bg-ok-soft" }[tone];
  const dot = { muted: "border border-muted", accent: "bg-accent", ok: "bg-ok" }[tone];
  return (
    <div className={cn("grid content-start gap-1.5 rounded-xl border p-3.5", ring)}>
      <p className="flex items-center gap-2">
        <span className={cn("h-2.5 w-2.5 rounded-full", dot)} aria-hidden />
        <span className="font-mono text-[12px] font-semibold">{code}</span>
        <span className="text-[12.5px] text-muted">· {label}</span>
      </p>
      <div className="grid gap-1 text-[12.5px] leading-snug text-muted">{children}</div>
    </div>
  );
}

function Edge({ children }: { children: ReactNode }) {
  return (
    <div className="grid place-items-center content-center gap-1 py-1 text-center md:px-1.5 md:py-0">
      <span aria-hidden className="font-mono text-[14px] text-muted">
        <span className="md:hidden">↓</span>
        <span className="hidden md:inline">→</span>
      </span>
      <span className="max-w-[16ch] text-[11.5px] font-semibold leading-tight">{children}</span>
    </div>
  );
}

export function EscrowMachine() {
  const parts = splitTotal(DEAL_TOTAL);
  const mid = parts[1];
  const pay = splitPayout(mid?.amount ?? 0, STANDARD_FEE_PCT);
  return (
    <div className="grid gap-4">
      {/* input */}
      <div className="grid gap-1">
        <div className={cn("grid content-start gap-1.5 rounded-xl border p-3.5", KIND.in.box)}>
          <p className={cn("font-mono text-[10px] font-semibold uppercase tracking-[0.09em]", KIND.in.tag)}>Kirish</p>
          <p className="text-[14.5px] font-semibold leading-snug">«Tanlash»: summa escrow’ga</p>
          <p className="text-[12.5px] leading-snug text-muted">Buyurtmachi {som(DEAL_TOTAL)} ni oldindan qo‘yadi. Summa bosqichlarga so‘mgacha aniq bo‘linadi:</p>
          <span className="grid max-w-sm gap-0.5 font-mono text-[10.5px]">
            {parts.map((p) => (
              <span key={p.order} className="flex justify-between gap-2">
                <span className="truncate">
                  {p.pct}% {p.title}
                </span>
                <span className="text-muted">{som(p.amount).replace(" so‘m", "")}</span>
              </span>
            ))}
          </span>
        </div>
        <Arrow bp="never" />

        {/* processing: the state machine of one milestone */}
        <div className="grid content-start gap-2 rounded-xl border border-ok/50 p-3.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-ok">Qoida · har bosqich holati</p>
          <div className="grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
            <State code="held" label={MILESTONE_STATUS_LABEL.held} tone="muted">
              <span>Pul platformada. Dizayner pul borligini ko‘rib ishlaydi.</span>
            </State>
            <Edge>Fayl topshirildi</Edge>
            <State code="submitted" label={MILESTONE_STATUS_LABEL.submitted} tone="accent">
              <span>SHA-256 muhr va vaqt. Asl fayl qulflangan, buyurtmachi suv belgili ko‘rinishni ko‘radi.</span>
              <span className="font-mono text-[10.5px] text-ink">taymer: {AUTO_RELEASE_HOURS} soat</span>
            </State>
            <Edge>
              Qabul qilindi yoki {AUTO_RELEASE_HOURS} soat jim
            </Edge>
            <State code="paid" label={MILESTONE_STATUS_LABEL.paid} tone="ok">
              <span>Komissiya to‘lovda ushlanadi, fayl ochiladi.</span>
            </State>
          </div>
          {/* the return loop: submitted → held */}
          <div className="grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="flex items-start gap-2 rounded-lg border border-dashed border-rose/60 px-3 py-2 text-[12px] leading-snug md:col-span-3 md:rounded-t-none md:border-t-0">
              <span aria-hidden className="font-mono text-rose">↺</span>
              <span>
                <b className="font-semibold text-rose">{MILESTONE_STATUS_LABEL.returned}</b>
                <span className="text-muted"> · submitted → held: buyurtmachi izoh bilan qaytaradi, dizayner tuzatib qayta topshiradi. Pul escrow’da qoladi.</span>
              </span>
            </div>
          </div>
        </div>
        <Arrow bp="never" />

        <div className={cn("grid content-start gap-1.5 rounded-xl border p-3.5", KIND.out.box)}>
          <p className={cn("font-mono text-[10px] font-semibold uppercase tracking-[0.09em]", KIND.out.tag)}>Natija</p>
          <p className="text-[14.5px] font-semibold leading-snug">Pul va fayl</p>
          <p className="text-[12.5px] leading-snug opacity-80">
            {mid ? `${mid.title}: ${som(mid.amount)} − ${STANDARD_FEE_PCT}% = ` : ""}
            <b className="font-semibold">{som(pay.net)}</b> dizaynerga. Asl DXF va PDF ochiladi, bosqich jarayon kartasiga tushadi.
          </p>
          <p className="mt-auto pt-1 font-mono text-[10.5px] opacity-70">
            komissiya {STANDARD_FEE_PCT}% / {REDUCED_FEE_PCT}% · buyurtmachi 0%
          </p>
        </div>
      </div>
    </div>
  );
}
