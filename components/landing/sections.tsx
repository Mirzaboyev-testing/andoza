"use client";

import Link from "next/link";
import type { Milestone, Product, Project, Stage, User } from "@/lib/types";
import { STAGE_FORMATS, STAGE_LABEL } from "@/lib/labels";
import { cn, dayMonth, shortHash, stamp } from "@/lib/format";
import { loginAs } from "@/lib/actions/auth";
import { Art, StageThumb } from "@/components/art/art";
import { Avatar, ButtonLink, Chip } from "@/components/ui/primitives";
import { EscrowTape } from "@/components/ui/data-viz";
import { ThemeToggle } from "@/components/shell/shell-client";
import { Icon } from "@/components/shell/icons";
import { GUIDE_PATH, REPO_URL, withBase } from "@/lib/env";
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

export function LandingHeader({ user }: { user: User | null | undefined }) {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper/85 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <Wrap className="flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="ANDOZA bosh sahifa">
          <Wordmark />
        </Link>
        <nav aria-label="Bo‘limlar" className="hidden items-center gap-7 text-[13.5px] font-medium text-muted lg:flex">
          <a href="#ustunlar" className="transition hover:text-ink">
            Platforma
          </a>
          <a href="#karta" className="transition hover:text-ink">
            Jarayon kartasi
          </a>
          <a href="#qanday" className="transition hover:text-ink">
            Qanday ishlaydi
          </a>
          <a href="#dokon" className="transition hover:text-ink">
            Do‘kon
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub’da kod"
            className="grid h-10 w-10 place-items-center rounded-full border border-rule bg-sheet text-muted transition hover:text-ink md:flex md:w-auto md:gap-2 md:px-3.5 md:text-[13.5px] md:font-semibold"
          >
            <Icon name="code" size={17} />
            <span className="hidden md:inline">GitHub</span>
          </a>
          <ThemeToggle />
          {user ? (
            <ButtonLink href="/dashboard" size="md">
              Kabinet →
            </ButtonLink>
          ) : (
            <>
              <span className="hidden sm:block">
                <ButtonLink href="/login" variant="ghost">
                  Kirish
                </ButtonLink>
              </span>
              <ButtonLink href="/login">Demo’ga kirish</ButtonLink>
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

/** The platform's two entry points, side by side. Both lead to /login (it has a role switch). */
export function RoleEntry({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-2.5 sm:grid-cols-2", className)}>
      {ENTRIES.map((e, i) => (
        <Link
          key={e.role}
          href={`/login?role=${e.role}`}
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
              (fabrika, brend yoki to‘y libosi tikdirayotgan kelin) bir jumla yozadi, AI mos dizaynerni foiz bilan topadi.
            </p>
            <RoleEntry />
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px]">
              <a href="#qanday" className="font-semibold text-accent">
                Qanday ishlaydi ↓
              </a>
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
            variant="studio"
            label="Indigo trench"
            sub="Look 01 · AW26"
            className="col-span-2 h-[300px] rounded-2xl sm:h-[420px] lg:col-span-5 lg:row-span-2 lg:h-auto"
          />
          <Art variant="ikatDress" label="Atlas ko‘ylak" sub="Look 02 · SS27" className="h-[210px] rounded-2xl sm:h-[260px] lg:col-span-4 lg:h-auto" />
          <Art variant="pleat" label="Plisse" sub="Mato · ipak" className="h-[210px] rounded-2xl sm:h-[260px] lg:col-span-3 lg:h-auto" />
          <Art variant="paper" label="Andoza · DXF" sub="Texnik chizma" className="h-[170px] rounded-2xl sm:h-[220px] lg:col-span-3 lg:h-auto" />
          <Art variant="trio" label="«Navro‘z» kapsulasi" sub="Drop · SS27" className="h-[170px] rounded-2xl sm:h-[220px] lg:col-span-4 lg:h-auto" />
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
    line: "Jarayon kartasi: moodboarddan namunagacha 7 bosqich, har fayl muallif nomiga muhrlanadi.",
  },
  {
    n: "02",
    title: "Ishla",
    tag: "Buyurtma",
    line: "Aqlli brief, foizli moslik va escrow: pul har bosqich qabul qilinganda o‘tadi.",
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
    line: "Mahorat sinovlari, tanlov va vakansiyalar. Belgi faqat isbot bilan beriladi.",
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
              <p className="label mt-1">bosqich tasdiqlangan</p>
            </div>
          </div>
          {designer && (
            <div className="mt-4 flex items-center gap-2.5">
              <Avatar name={designer.name} hue={designer.hue} size={30} />
              <span className="text-[13.5px] font-semibold">{designer.name}</span>
              <span className="text-[12.5px] text-muted">· {designer.city}</span>
            </div>
          )}
          <div className="-mx-4 mt-5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:thin]">
            <ol className="grid min-w-[620px] grid-cols-7 gap-2">
              {stages.map((s, i) => (
                <li key={s.id} className="grid gap-1.5">
                  <StageThumb type={s.type} className="aspect-[3/4] w-full" />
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
  ["AI briefni to‘ldiradi", "Mato, o‘lcham, muddat, byudjet. Mos dizaynerlar foiz bilan chiqadi."],
  ["Taklif va escrow", "Buyurtmachi dizaynerni tanlaydi, pul escrow’ga tushadi, NDA avtomatik."],
  ["Bosqich fayl bilan", "Har topshiriq muhrlanadi. Qabul qilinsa, 30% darhol o‘tadi."],
  ["Sharh va yangi belgi", "Yakunda sharh va Mahorat pasportiga tasdiqlangan belgi."],
];

export function HowItWorks({ contract }: { contract?: { title: string; parties: string; total: number; milestones: Milestone[] } }) {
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

        {contract && (
          <div className="mt-14 grid gap-5 rounded-3xl border border-rule bg-sheet p-5 sm:p-7 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:items-center lg:gap-10">
            <div>
              <p className="label text-ok!">● Jonli misol · bazadan</p>
              <p className="display mt-2 text-[26px] leading-tight sm:text-[30px]">{contract.title}</p>
              <p className="mt-1.5 text-[13.5px] text-muted">{contract.parties}</p>
            </div>
            <EscrowTape milestones={contract.milestones} total={contract.total} />
          </div>
        )}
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
          <p className="mt-6 font-mono text-[11px] opacity-55">Manba: gov.uz, ADLI, 13.02.2026</p>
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
        <Avatar name={p.user.name} hue={p.user.hue} size={46} />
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
    { title: "Men dizaynerman", line: "Portfolio, mos brieflar, shartnoma, do‘kon", list: designers },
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

export function LandingFooter() {
  return (
    <footer className="border-t border-rule">
      <Wrap className="grid gap-10 py-12 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <Wordmark size={34} />
          <p className="display mt-2 text-[20px] italic text-muted">dizayndan daromadgacha</p>
          <p className="mt-4 max-w-sm text-[13.5px] text-muted">Fashion dizaynerlar va buyurtmachilar uchun platforma: fabrika, brend yoki shaxsiy mijoz. Hackathon MVP, Toshkent, 2026.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[13.5px]">
          <p className="label col-span-2 mb-1">Platforma</p>
          <Link href="/login" className="text-muted hover:text-ink">
            Dizaynerlar
          </Link>
          <Link href="/login" className="text-muted hover:text-ink">
            Brieflar
          </Link>
          <a href="#dokon" className="text-muted hover:text-ink">
            Do‘kon
          </a>
          <a href="#ustunlar" className="text-muted hover:text-ink">
            Karyera
          </a>
          <p className="label col-span-2 mb-1 mt-4">Loyiha</p>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">
            GitHub’da kod ↗
          </a>
          <a href={withBase(GUIDE_PATH)} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink">
            Qo‘llanma ↗
          </a>
        </div>
      </Wrap>
      <Wrap className="flex flex-wrap justify-between gap-2 border-t border-rule py-5 font-mono text-[11px] text-muted">
        <span>© 2026 ANDOZA</span>
        <span>Barcha ism va kompaniyalar demo uchun</span>
      </Wrap>
    </footer>
  );
}
