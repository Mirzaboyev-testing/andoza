"use client";

import Link from "next/link";
import type { Product, Project, Stage, User } from "@/lib/types";
import { STAGE_FORMATS, STAGE_LABEL } from "@/lib/labels";
import { cn, dayMonth, shortHash, som, stamp } from "@/lib/format";
import { loginAs } from "@/lib/actions/auth";
import { Art, StageThumb } from "@/components/art/art";
import { AUTO_RELEASE_HOURS, STANDARD_FEE_PCT, splitPayout } from "@/lib/rules";
import { Avatar, Bar, ButtonLink, Chip } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/shell/shell-client";
import { ProductVisual } from "@/components/shop/product-visual";
import { ProductCard } from "@/components/shop/product-card";

// Public landing page sections (outside the app shell). Rendered by the client LandingView.

export function Wrap({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[1280px]", className)}
      style={{ paddingLeft: "max(16px, env(safe-area-inset-left, 0px))", paddingRight: "max(16px, env(safe-area-inset-right, 0px))" }}
    >
      {children}
    </div>
  );
}

function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="display font-semibold leading-none tracking-[-0.02em]" style={{ fontSize: size }}>
        ANDOZA
      </span>
      <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-hidden />
    </span>
  );
}

function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("label text-accent!", className)}>{children}</p>;
}

/* ---------------- header ---------------- */

/** `sectionsAt`: prefix for the #section links when rendered on another page (e.g. withBase("/") on /demo). */
export function LandingHeader({ user, sectionsAt = "" }: { user: User | null | undefined; sectionsAt?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/85 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <Wrap className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="ANDOZA bosh sahifa">
          <Wordmark />
        </Link>
        <nav aria-label="Bo‘limlar" className="hidden items-center gap-7 text-[13.5px] font-medium text-muted lg:flex">
          <a href={`${sectionsAt}#ustunlar`} className="transition hover:text-ink">
            Platforma
          </a>
          <a href={`${sectionsAt}#karta`} className="transition hover:text-ink">
            Jarayon kartasi
          </a>
          <a href={`${sectionsAt}#qanday`} className="transition hover:text-ink">
            Qanday ishlaydi
          </a>
          {/* xl only: at lg (1024 px) the row is already full when the sign-up buttons show */}
          <a href={`${sectionsAt}#jarayon`} className="hidden transition hover:text-ink xl:inline">
            Moda jarayoni
          </a>
          <a href={`${sectionsAt}#ishonch`} className="transition hover:text-ink">
            Ishonch
          </a>
          <a href={`${sectionsAt}#narxlar`} className="transition hover:text-ink">
            Narxlar
          </a>
          <a href={`${sectionsAt}#dokon`} className="transition hover:text-ink">
            Do‘kon
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {/* phones: no room for the theme switch (it follows the system theme there) */}
          <ThemeToggle className="hidden sm:grid" />
          {user ? (
            <ButtonLink href="/dashboard" size="md">
              Kabinet →
            </ButtonLink>
          ) : (
            <>
              {/* phones get compact buttons so "Kirish" fits next to sign-up at 360–375px */}
              <ButtonLink href="/login?mode=signin" variant="ghost" size="sm" className="sm:hidden">
                Kirish
              </ButtonLink>
              <ButtonLink href="/login" size="sm" className="sm:hidden">
                Hisob ochish
              </ButtonLink>
              <span className="hidden sm:block">
                <ButtonLink href="/login?mode=signin" variant="ghost">
                  Kirish
                </ButtonLink>
              </span>
              <span className="hidden sm:block">
                <ButtonLink href="/login">Ro‘yxatdan o‘tish</ButtonLink>
              </span>
            </>
          )}
        </div>
      </Wrap>
    </header>
  );
}

/* ---------------- the two roles ---------------- */

const ENTRIES = [
  { role: "designer", kicker: "Dizayner", title: "Men dizaynerman", line: "Portfolio isbot bilan, buyurtma, do‘kon va karyera" },
  { role: "company", kicker: "Buyurtmachi", title: "Menga dizayner kerak", line: "Fabrika, brend yoki to‘y libosi: bir jumla yozing" },
] as const;

/** The platform's two entry points, side by side. Each opens sign-up with that role chosen. */
export function RoleEntry({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-2.5 sm:grid-cols-2", className)}>
      {ENTRIES.map((e, i) => (
        <Link
          key={e.role}
          href={`/login?mode=register&role=${e.role}`}
          className={cn(
            "lift group grid content-start gap-1 rounded-2xl border p-4 text-left sm:p-5",
            i === 0 ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet text-ink hover:border-ink/40",
          )}
        >
          <span className={cn("font-mono text-[10.5px] uppercase tracking-[0.1em]", i === 0 ? "opacity-70" : "text-muted")}>{e.kicker}</span>
          <span className="display flex items-baseline justify-between gap-2 text-[24px] leading-tight sm:text-[26px]">
            {e.title}
            <span aria-hidden className="text-[18px] transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </span>
          <span className={cn("text-[13px] leading-snug", i === 0 ? "opacity-75" : "text-muted")}>{e.line}</span>
        </Link>
      ))}
    </div>
  );
}

/* ---------------- hero ---------------- */

export function Hero({ user }: { user: User | null | undefined }) {
  return (
    <section className="pattern-paper border-b border-rule">
      <Wrap className="pb-10 pt-7 sm:pb-14 sm:pt-10">
        <div className="flex items-center justify-between gap-4 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
          <span>No. 01 — Qish 2026</span>
          <span className="hidden sm:inline">Fashion dizaynerlar va brendlar platformasi</span>
          <span>Toshkent · UZ</span>
        </div>
        <div className="seam mt-3" />

        <h1
          className="display rise mt-5 whitespace-nowrap text-center leading-[0.8] tracking-[-0.045em] sm:mt-7"
          style={{ fontSize: "clamp(62px, 19.2vw, 272px)" }}
        >
          ANDOZA
        </h1>

        <div className="mt-6 grid gap-6 sm:mt-9 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
          <p className="display text-[36px] italic leading-[0.98] sm:text-[56px]">
            dizayndan
            <br />
            daromadgacha
          </p>
          <div className="grid gap-5">
            <p className="max-w-lg text-[16px] leading-relaxed text-muted sm:text-[17px]">
              Fashion dizaynerlar uchun platforma: jarayon <b className="font-semibold text-ink">isbot bilan</b>, buyurtma{" "}
              <b className="font-semibold text-ink">escrow bilan</b>, andoza <b className="font-semibold text-ink">litsenziya bilan</b>. Buyurtmachi
              (fabrika, brend yoki to‘y libosi tikdirayotgan kelin) bir jumla yozadi, AI mos dizaynerlarni moslik foizi bilan ko‘rsatadi.
            </p>
            <RoleEntry />
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px]">
              <a href="#qanday" className="font-semibold text-accent">
                Qanday ishlaydi ↓
              </a>
              <Link href="/demo" className="font-semibold text-accent">
                60 soniyalik demo →
              </Link>
              {user && (
                <Link href="/dashboard" className="text-muted hover:text-ink">
                  Siz <b className="font-semibold text-ink">{user.name.replace(" (demo)", "")}</b> sifatida kirgansiz · Kabinet →
                </Link>
              )}
            </p>
          </div>
        </div>

        {/* lookbook mosaic */}
        <div className="mt-10 grid grid-cols-2 gap-2 sm:mt-14 sm:gap-3 lg:grid-cols-12 lg:grid-rows-[250px_250px]">
          <Art
            variant="ikatDress"
            src="atlas-ikat-coat"
            label="Atlas palto"
            sub="Look 01 · AW26"
            className="col-span-2 h-[300px] rounded-2xl sm:h-[420px] lg:col-span-5 lg:row-span-2 lg:h-auto"
          />
          <Art variant="ikatDress" src="ikat-arch" label="Adras kimono" sub="Look 02 · SS27" className="h-[210px] rounded-2xl sm:h-[260px] lg:col-span-4 lg:h-auto" />
          <Art variant="pleat" src="terracotta-dress" label="Terrakota ko‘ylak" sub="Zig‘ir · SS27" className="h-[210px] rounded-2xl sm:h-[260px] lg:col-span-3 lg:h-auto" />
          <Art variant="paper" src="spring-sketch" label="Eskiz va tech pack" sub="Jarayon kartasi" className="h-[170px] rounded-2xl sm:h-[220px] lg:col-span-3 lg:h-auto" />
          <Art variant="trio" src="trio-stands" label="«Navro‘z» kapsulasi" sub="Drop · SS27" className="h-[170px] rounded-2xl sm:h-[220px] lg:col-span-4 lg:h-auto" />
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- live counts ---------------- */

export function LiveCounts({ items }: { items: { value: number; label: string; hint: string }[] }) {
  return (
    <section aria-label="Platforma raqamlarda" className="border-b border-rule">
      <Wrap>
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {items.map((x, i) => (
            <div
              key={x.label}
              className={cn(
                "grid gap-1.5 py-7 sm:py-9",
                i % 2 === 1 && "border-l border-rule pl-4 sm:pl-8",
                i % 2 === 0 && i > 0 && "lg:border-l lg:border-rule lg:pl-8",
                i < 2 && "border-b border-rule lg:border-b-0",
                i === 0 ? "pr-4" : "",
              )}
            >
              <p className="display text-[52px] leading-none [font-variant-numeric:lining-nums] sm:text-[68px]">{x.value}</p>
              <p className="text-[14px] font-semibold">{x.label}</p>
              <p className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
                {x.hint}
              </p>
            </div>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- four pillars ---------------- */

function MiniTape() {
  const segs = [
    { pct: 30, bg: "rgba(34,113,74,.32)", t: "30%" },
    { pct: 40, bg: "repeating-linear-gradient(135deg, rgba(43,57,144,.2) 0 6px, transparent 6px 12px)", t: "40%" },
    { pct: 30, bg: undefined, t: "30%" },
  ];
  let left = 0;
  return (
    <div className="grid h-28 content-center gap-2.5 rounded-xl border border-rule bg-sheet px-3">
      <div className="tape h-10">
        {segs.map((s, i) => {
          const el = (
            <span key={i} className="absolute inset-y-0 flex items-end justify-center pb-1 font-mono text-[10.5px] font-semibold" style={{ left: `${left}%`, width: `${s.pct}%`, background: s.bg }}>
              {s.t}
            </span>
          );
          const cut = i > 0 ? <span key={`c${i}`} className="absolute -inset-y-1 w-0.5 bg-on-tape" style={{ left: `calc(${left}% - 1px)` }} /> : null;
          left += s.pct;
          return [cut, el];
        })}
      </div>
      <p className="flex justify-between font-mono text-[10.5px] text-muted">
        <span className="text-ok">✓ To‘landi</span>
        <span className="text-accent">● Tekshiruvda</span>
        <span>○ Escrow</span>
      </p>
    </div>
  );
}

function MiniLadder() {
  const levels = ["Talaba", "Junior", "Middle", "Senior", "Art-dir."];
  return (
    <div className="flex h-28 items-end gap-1.5 rounded-xl border border-rule bg-sheet px-3 pb-2.5 pt-3">
      {levels.map((l, i) => (
        <div key={l} className="grid h-full flex-1 content-end justify-items-center gap-1">
          <span className={cn("w-full rounded-t-md", i < 2 ? "bg-ok/60" : i === 2 ? "bg-ink" : "bg-rule")} style={{ height: `${22 + i * 15}%` }} />
          <span className={cn("font-mono text-[9px]", i === 2 ? "font-semibold text-ink" : "text-muted")}>{l}</span>
        </div>
      ))}
    </div>
  );
}

const PILLARS = [
  {
    n: "01",
    title: "Ko‘rsat",
    tag: "Portfolio",
    line: "Jarayon kartasi: moodboarddan lookbookgacha 7 bosqich, har fayl muallif nomiga muhrlanadi.",
  },
  {
    n: "02",
    title: "Ishla",
    tag: "Buyurtma",
    line: "Aqlli buyurtma, foizli moslik va escrow: pul har bosqich qabul qilinganda o‘tadi.",
  },
  {
    n: "03",
    title: "Sot",
    tag: "Do‘kon",
    line: "Andoza, print va shablonni litsenziya bilan soting: shaxsiy, tijorat, eksklyuziv.",
  },
  {
    n: "04",
    title: "O‘s",
    tag: "Karyera",
    line: "Mini-darslar, mentor ko‘rigi va mahorat sinovi. Belgi faqat isbot bilan beriladi.",
  },
];

export function Pillars() {
  const visuals = [
    <div key="k" className="grid h-28 grid-cols-4 gap-1.5">
      {(["sketch", "techpack", "pattern", "sample"] as const).map((t) => (
        <StageThumb key={t} type={t} className="h-full w-full" />
      ))}
    </div>,
    <MiniTape key="i" />,
    <div key="s" className="relative h-28 overflow-hidden rounded-xl border border-rule">
      <ProductVisual type="andoza" cover="denim" className="h-full w-full" />
      <span className="absolute bottom-2 right-2 rounded-full bg-sheet/90 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-ink backdrop-blur">150 ming so‘mdan</span>
    </div>,
    <MiniLadder key="o" />,
  ];
  return (
    <section id="ustunlar" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end">
          <div>
            <Kicker>To‘rt ustun</Kicker>
            <h2 className="display mt-3 text-[40px] leading-[1.02] sm:text-[60px]">
              Dizaynerning butun yo‘li, <em className="font-normal">bitta joyda</em>
            </h2>
          </div>
          <p className="max-w-md text-[15.5px] text-muted lg:justify-self-end">
            Ko‘rsatish, kelishish, sotish va o‘sish: odatda to‘rt xil joyda, Telegram va naqd pul bilan. ANDOZA’da bir profil, bir tarix.
          </p>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <article key={p.n} className="grid content-start gap-4 border-t-2 border-ink pt-4">
              <div className="flex items-baseline justify-between">
                <span className="display text-[40px] italic leading-none text-muted/50">{p.n}</span>
                <span className="label">{p.tag}</span>
              </div>
              {visuals[i]}
              <h3 className="display text-[32px] leading-none">{p.title}</h3>
              <p className="text-[14.5px] leading-relaxed text-muted">{p.line}</p>
            </article>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- process card teaser ---------------- */

export function ProcessTeaser({ project, stages, designer }: { project: Project; stages: Stage[]; designer?: User }) {
  const last = stages[stages.length - 1];
  const approved = stages.find((s) => s.approvedBy)?.approvedBy;
  return (
    <section id="karta" className="scroll-mt-16 border-y border-rule bg-sheet">
      <Wrap className="grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center lg:gap-14">
        <div>
          <Kicker>Jarayon kartasi</Kicker>
          <h2 className="display mt-3 text-[40px] leading-[1.02] sm:text-[56px]">
            Portfolio emas, <em className="font-normal">isbot</em>
          </h2>
          <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-muted">
            Buyurtmachi chiroyli rasmni emas, jarayonni ko‘radi: eskiz, tech pack, DXF andoza va namuna. Har bosqich fayli sana va muallif bilan
            muhrlanadi.
          </p>
          <ul className="mt-7 grid gap-4">
            {[
              ["Fayl o‘zi isbot", "Rasm emas, ishchi fayl: PDF, DXF, ZPRJ."],
              ["Mualliflik muhri", "SHA-256 xesh va vaqt: nusxa ko‘chirilsa ham muallif aniq."],
              ["To‘lov bilan bog‘liq", "Qabul qilingan bosqich escrow’dan pulni chiqaradi."],
            ].map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                <span className="font-mono text-[11px] text-muted">0{i + 1}</span>
                <span>
                  <b className="block text-[15px] font-semibold">{t}</b>
                  <span className="text-[14px] text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 rounded-3xl border border-rule bg-paper p-4 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="label">Jarayon kartasi · {project.season}</p>
              <p className="display mt-1.5 text-[30px] leading-tight sm:text-[36px]">{project.title}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Chip>{project.category}</Chip>
                {project.fabric && <Chip tone="outline">{project.fabric}</Chip>}
              </div>
            </div>
            <div className="text-right">
              <p className="display text-[40px] leading-none [font-variant-numeric:lining-nums]">
                {stages.length}
                <span className="text-muted"> / 7</span>
              </p>
              <p className="label mt-1">bosqich muhrlangan</p>
            </div>
          </div>
          {designer && (
            <div className="mt-4 flex items-center gap-2.5">
              <Avatar name={designer.name} id={designer.id} hue={designer.hue} size={30} />
              <span className="text-[13.5px] font-semibold">{designer.name}</span>
              <span className="text-[12.5px] text-muted">· {designer.city}</span>
            </div>
          )}
          <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:thin]">
            <ol className="grid min-w-[620px] grid-cols-7 gap-2">
              {stages.map((s, i) => (
                <li key={s.id} className="grid gap-1.5">
                  <StageThumb type={s.type} photos={s.photos} className="aspect-[3/4] w-full" />
                  <span className="font-mono text-[10px] text-muted">0{i + 1}</span>
                  <span className="text-[12px] font-semibold leading-tight">{STAGE_LABEL[s.type]}</span>
                  <span className="font-mono text-[10px] text-muted">{STAGE_FORMATS[s.type]}</span>
                  <span className="font-mono text-[10px] text-ok">✓ {dayMonth(s.createdAt)}</span>
                </li>
              ))}
            </ol>
          </div>
          {last && (
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl border border-rule bg-sheet px-4 py-3 text-[12px] text-muted sm:rounded-full">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-hidden /> Mualliflik muhri
              </span>
              <span className="font-mono">{stamp(last.createdAt)}</span>
              <span className="font-mono">SHA-256 {shortHash(last.sha256)}</span>
              {approved && <span className="font-semibold text-ok">✓ {approved.replace(" (demo)", "")} qabul qildi</span>}
            </div>
          )}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- how it works ---------------- */

const STEPS = [
  ["Buyurtmachi bir jumla yozadi", "«Yozgi ayollar ko‘ylagi, paxtadan, 500 dona, may oxirigacha.»"],
  ["AI buyurtmani to‘ldiradi", "Mato, o‘lcham, muddat, byudjet. Mos dizaynerlar moslik foizi bilan chiqadi."],
  ["Ariza va escrow", "Buyurtmachi dizaynerni tanlaydi, pul escrow’ga tushadi, NDA avtomatik."],
  ["Bosqich fayl bilan", "Fayl muhrlanadi va qulflanadi. Qabul qilinsa yoki 72 soat javob bo‘lmasa, pul o‘tadi."],
  ["Sharh va yangi belgi", "Yakunda sharh va Mahorat pasportiga tasdiqlangan belgi."],
];

export function HowItWorks() {
  return (
    <section id="qanday" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <Kicker>Qanday ishlaydi</Kicker>
        <h2 className="display mt-3 max-w-3xl text-[40px] leading-[1.02] sm:text-[60px]">
          Bir jumladan <em className="font-normal">to‘langan ishgacha</em>
        </h2>

        <div className="relative mt-12">
          <div className="tape absolute inset-x-0 top-0 hidden h-4 rounded-[3px] md:block" aria-hidden />
          <ol className="grid gap-8 md:grid-cols-5 md:gap-5 md:pt-10">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-3 md:grid-cols-1 md:gap-2">
                <span className="absolute -top-[46px] left-0 hidden h-[30px] w-0.5 bg-on-tape md:block" aria-hidden />
                <span className="display text-[34px] italic leading-none text-accent">0{i + 1}</span>
                <span>
                  <b className="block text-[16px] font-semibold leading-snug">{t}</b>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>

      </Wrap>
    </section>
  );
}

/* ---------------- trust ---------------- */

function Lock({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <rect x="3" y="7" width="10" height="7.5" rx="1.6" fill="currentColor" />
      <path d="M5.3 7V5.3a2.7 2.7 0 0 1 5.4 0V7" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function TrustVisual() {
  const segs = [
    { pct: 30, bg: "rgba(34,113,74,.32)", label: <>30% ✓</> },
    {
      pct: 40,
      bg: "repeating-linear-gradient(135deg, rgba(43,57,144,.2) 0 6px, transparent 6px 12px)",
      label: (
        <span className="inline-flex items-center gap-1">
          <Lock size={11} /> {AUTO_RELEASE_HOURS} soat
        </span>
      ),
    },
    { pct: 30, bg: undefined, label: <>30%</> },
  ];
  let left = 0;
  return (
    <div className="min-w-0 rounded-3xl border border-rule bg-paper p-4 shadow-card sm:p-6" role="img" aria-label="Bosqichli to‘lov: birinchi bosqich to‘langan, ikkinchisi tekshiruvda va fayli qulflangan, uchinchisi escrow’da">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label">Bosqichli to‘lov · escrow</p>
        <p className="font-mono text-[13px] font-semibold">8 500 000 so‘m</p>
      </div>
      <p className="display mt-1.5 text-[24px] leading-tight">Erkaklar ko‘ylagi, 3 bosqich</p>

      <div className="tape mt-5 h-12">
        {segs.map((sg, i) => {
          const el = (
            <span
              key={i}
              className="absolute inset-y-0 flex items-end justify-center pb-1.5 font-mono text-[11px] font-semibold"
              style={{ left: `${left}%`, width: `${sg.pct}%`, background: sg.bg }}
            >
              {sg.label}
            </span>
          );
          const cut = i > 0 ? <span key={`c${i}`} className="absolute -inset-y-1 w-0.5 bg-on-tape" style={{ left: `calc(${left}% - 1px)` }} /> : null;
          left += sg.pct;
          return [cut, el];
        })}
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11.5px] leading-snug">
        <span className="text-ok">✓ Eskizlar · to‘landi</span>
        <span className="text-accent">● Tech pack · tekshiruvda</span>
        <span className="text-muted">○ Namuna · escrow’da</span>
      </div>

      <div className="seam my-5" />

      <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-4">
        <div className="relative">
          <StageThumb type="techpack" className="aspect-[3/4] w-full" />
          <span aria-hidden className="pointer-events-none absolute inset-0 grid place-content-center gap-2 overflow-hidden rounded-xl">
            {[0, 1, 2].map((k) => (
              <span key={k} className="-rotate-[28deg] whitespace-nowrap font-mono text-[8px] font-semibold tracking-[0.18em] text-rose/60">
                ANDOZA · ANDOZA
              </span>
            ))}
          </span>
          <span className="absolute -bottom-1.5 -right-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink text-sheet ring-2 ring-paper">
            <Lock size={13} />
          </span>
        </div>
        <div className="grid min-w-0 content-start gap-1">
          <p className="truncate font-mono text-[12.5px] font-semibold">tech_pack_v3.pdf</p>
          <p className="text-[13px] leading-snug text-muted">Buyurtmachi suv belgili ko‘rinishni ko‘radi. Asl fayl bosqich to‘langach ochiladi.</p>
          <p className="font-mono text-[11px] text-muted">SHA-256 89de…17e0 · muhrlangan</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl bg-sheet p-3.5">
        <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
          <span className="font-semibold">Buyurtmachi javobi</span>
          <span className="font-mono text-muted">41 soat qoldi</span>
        </div>
        <div className="mt-2">
          <Bar pct={43} />
        </div>
        <p className="mt-2 text-[12px] leading-snug text-muted">
          Javob bo‘lmasa, {AUTO_RELEASE_HOURS} soat to‘lganda {som(3_400_000)} (komissiyadan keyin {som(splitPayout(3_400_000, STANDARD_FEE_PCT).net)}) dizaynerga
          o‘zi o‘tadi.
        </p>
      </div>
    </div>
  );
}

export function Trust() {
  const rules = [
    {
      t: "Pul ish boshlanishidan oldin escrow’da",
      d: "Buyurtmachi to‘liq summani oldindan platformaga qo‘yadi. Dizayner pul borligini ko‘rib ishni boshlaydi.",
    },
    {
      t: "Asl fayl to‘lovgacha qulflangan",
      d: "Buyurtmachi faqat suv belgili ko‘rinishni ko‘radi. DXF va tech pack bosqich to‘langandan keyin ochiladi.",
    },
    {
      t: `${AUTO_RELEASE_HOURS} soat jim tursa, pul o‘tadi`,
      d: `Buyurtmachi ${AUTO_RELEASE_HOURS} soat ichida qabul ham qilmasa, izoh bilan qaytarmasa ham, bosqich puli dizaynerga avtomatik o‘tadi.`,
    },
  ];
  return (
    <section id="ishonch" className="scroll-mt-16 border-y border-rule bg-sheet">
      <Wrap className="py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14">
          <div>
            <Kicker>Ishonch</Kicker>
            <h2 className="display mt-3 text-[40px] leading-[1.02] sm:text-[56px]">
              Ish topshirildi, <em className="font-normal">pul albatta o‘tadi</em>
            </h2>
            <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-muted">
              Dizaynerning eng katta xavfi: ish topshirilgach buyurtmachi g‘oyib bo‘ladi. Shu sabab kompaniyalar ham dizaynerga ishonmay qolgan.
              ANDOZA’da uchta qoida buni imkonsiz qiladi.
            </p>
            <ol className="mt-8 grid gap-5">
              {rules.map((r, i) => (
                <li key={r.t} className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-t border-rule pt-4">
                  <span className="display text-[30px] italic leading-none text-accent">0{i + 1}</span>
                  <span>
                    <b className="block text-[16.5px] font-semibold leading-snug">{r.t}</b>
                    <span className="mt-1 block text-[14px] leading-relaxed text-muted">{r.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <TrustVisual />
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-2">
          <div className="bg-paper p-5 sm:p-6">
            <p className="label">Ikki tomonlama reyting</p>
            <p className="display mt-2 text-[24px] leading-tight">Dizaynerlar ham buyurtmachini baholaydi</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Har shartnomadan keyin buyurtmachi ham baho oladi: to‘lov tezligi, aniq buyurtma, muloqot. Kim qanday to‘lashini hamma oldindan ko‘radi.
            </p>
          </div>
          <div className="bg-paper p-5 sm:p-6">
            <p className="label">Bilim va tajriba</p>
            <p className="display mt-2 text-[24px] leading-tight">Tajriba ham shu yerda to‘planadi</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Mini-darslar, Senior dizaynerdan mentor ko‘rigi va mahorat sinovi. Talaba birinchi buyurtmasiga isbotli portfolio bilan keladi.
            </p>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- Uzbekistan context ---------------- */

export function ContextBand() {
  const stats = [
    ["$2,6 mlrd", "to‘qimachilik eksporti, 2025"],
    ["$4 mlrd", "2026-yil eksport maqsadi"],
    ["$700 mln", "shundan e-tijorat orqali"],
  ];
  return (
    <section className="bg-ink text-sheet">
      <Wrap className="grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-end lg:gap-14">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-70">O‘zbekiston konteksti</p>
          <h2 className="display mt-3 text-[36px] leading-[1.04] sm:text-[52px]">
            Fabrikalar o‘z brendiga o‘tmoqda. Ularga <em className="font-normal">dizayner</em> kerak.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed opacity-75">
            ANDOZA fabrika va dizayner o‘rtasidagi ko‘prik: topish, kelishish va to‘lash bir joyda, har qadam hujjatli.
          </p>
        </div>
        <div>
          <div className="grid gap-6 sm:grid-cols-3 sm:gap-4">
            {stats.map(([v, l]) => (
              <div key={v} className="border-t border-sheet/25 pt-4">
                <p className="display text-[44px] leading-none [font-variant-numeric:lining-nums] sm:text-[48px] xl:text-[56px]">{v}</p>
                <p className="mt-2 text-[13.5px] opacity-75">{l}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 font-mono text-[11px] opacity-75">Manba: gov.uz, ADLI, 13.02.2026</p>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- shop teaser ---------------- */

export function ShopTeaser({ products, users }: { products: Product[]; users: Map<string, User> }) {
  if (!products.length) return null;
  return (
    <section id="dokon" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Kicker>Do‘kon</Kicker>
            <h2 className="display mt-3 text-[40px] leading-[1.02] sm:text-[60px]">
              Andoza ham <em className="font-normal">daromad</em>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] text-muted">
            Bir marta chizilgan andoza yuzlab marta sotiladi. Har xarid litsenziya guvohnomasi bilan.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} designer={users.get(p.designerId)} />
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- demo CTA ---------------- */

export type Persona = { user: User; sub: string; detail?: string };

function PersonaButton({ p }: { p: Persona }) {
  return (
    <form action={loginAs}>
      <input type="hidden" name="userId" value={p.user.id} />
      <button className="lift flex w-full items-center gap-3.5 rounded-2xl border border-rule bg-sheet p-3.5 text-left">
        <Avatar name={p.user.name} id={p.user.id} hue={p.user.hue} size={46} />
        <span className="min-w-0 flex-1">
          <span className="display block truncate text-[19px] leading-tight">{p.user.name.replace(" (demo)", "")}</span>
          <span className="block truncate text-[12.5px] text-muted">{p.sub}</span>
          {p.detail && <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">{p.detail}</span>}
        </span>
        <span className="text-[18px] text-muted" aria-hidden>
          →
        </span>
      </button>
    </form>
  );
}

export function DemoCta({ designers, customers }: { designers: Persona[]; customers: Persona[] }) {
  const groups = [
    { title: "Men dizaynerman", line: "Portfolio, mos buyurtmalar, shartnoma, do‘kon", list: designers },
    { title: "Menga dizayner kerak", line: "Fabrika, brend yoki shaxsiy buyurtma", list: customers },
  ];
  return (
    <section className="pattern-paper border-t border-rule">
      <Wrap className="py-16 sm:py-24">
        <div className="text-center">
          <Kicker>Demo · parolsiz</Kicker>
          <h2 className="display mx-auto mt-3 max-w-3xl text-[42px] leading-[1.02] sm:text-[68px]">
            Ikki daqiqada <em className="font-normal">o‘zingiz ko‘ring</em>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[15.5px] text-muted">Rolingizni tanlang va tayyor personani bosing. Barcha ism va kompaniyalar test uchun.</p>
        </div>
        <div className="mx-auto mt-10 grid max-w-4xl gap-8 lg:grid-cols-2 lg:gap-6">
          {groups.map((g) => (
            <div key={g.title} className="grid content-start gap-3">
              <div className="border-t-2 border-ink pt-3">
                <p className="display text-[26px] leading-tight">{g.title}</p>
                <p className="text-[13.5px] text-muted">{g.line}</p>
              </div>
              {g.list.map((p) => (
                <PersonaButton key={p.user.id} p={p} />
              ))}
            </div>
          ))}
        </div>
        <p className="mt-8 text-center">
          <Link href="/login" className="text-[13.5px] font-semibold text-accent">
            Boshqa personalar va ro‘yxatdan o‘tish →
          </Link>
        </p>
      </Wrap>
    </section>
  );
}

/* ---------------- footer ---------------- */

export function LandingFooter({ sectionsAt = "" }: { sectionsAt?: string }) {
  return (
    <footer className="border-t border-rule">
      <Wrap className="grid gap-10 py-12 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <Wordmark size={34} />
          <p className="display mt-2 text-[20px] italic text-muted">dizayndan daromadgacha</p>
          <p className="mt-4 max-w-sm text-[13.5px] text-muted">Fashion dizaynerlar va buyurtmachilar uchun platforma: fabrika, brend yoki shaxsiy mijoz. Hakaton MVP, Toshkent, 2026.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[13.5px]">
          <p className="label col-span-2 mb-1">Platforma</p>
          <Link href="/designers" className="text-muted hover:text-ink">
            Dizaynerlar
          </Link>
          <Link href="/briefs" className="text-muted hover:text-ink">
            Buyurtmalar
          </Link>
          <a href={`${sectionsAt}#dokon`} className="text-muted hover:text-ink">
            Do‘kon
          </a>
          <Link href="/jobs" className="text-muted hover:text-ink">
            Karyera
          </Link>
          <Link href="/texnologiya" className="text-muted hover:text-ink">
            Texnologiya
          </Link>
          <Link href="/demo" className="font-semibold text-accent">
            60 soniyalik demo →
          </Link>
        </div>
      </Wrap>
      <Wrap className="flex flex-wrap justify-between gap-2 border-t border-rule py-5 font-mono text-[11px] text-muted">
        <span>© 2026 ANDOZA</span>
        <span>Barcha ism va kompaniyalar demo uchun</span>
      </Wrap>
    </footer>
  );
}
