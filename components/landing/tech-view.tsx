"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDB } from "@/lib/db";
import { useSessionUser } from "@/lib/session";
import { rankDesigners } from "@/lib/match";
import { withBase } from "@/lib/env";
import { cn, som } from "@/lib/format";
import { AUTO_RELEASE_HOURS, REDUCED_FEE_PCT, STANDARD_FEE_PCT, splitPayout } from "@/lib/rules";
import { plainName } from "@/components/deal/plan";
import { LandingFooter, LandingHeader, Wrap } from "./sections";
import { EscrowMachine, Flow, TECHPACK_FLOW, briefFlow, type TopMatch } from "./tech-flows";

// /texnologiya: input → processing → output, where the AI is (and is not), where the data
// comes from, the MVP's limits and the running cost. Public page, outside the (app) gate.

const USD_SOM = 12_700;
const PRICE_IN = 0.25; // $ per 1M input tokens, Gemini 3.1 Flash-Lite (paid tier)
const PRICE_OUT = 1.5; // $ per 1M output tokens
const BRIEF_TOKENS = { in: 1_200, out: 600 };
const TECHPACK_TOKENS = { in: 2_000, out: 1_500 };
const costSom = (t: { in: number; out: number }) => ((t.in * PRICE_IN + t.out * PRICE_OUT) / 1_000_000) * USD_SOM;

const NAV = [
  ["oqimlar", "Uch oqim"],
  ["ai", "AI qayerda"],
  ["malumot", "Ma’lumot"],
  ["mvp", "MVP chegaralari"],
  ["xarajat", "Xarajat"],
  ["stack", "Stack"],
] as const;

/** Big Bodoni figures: its hairline "≈" nearly vanishes, so the sign is set in the UI font. */
function Figure({ v }: { v: string }) {
  if (!v.startsWith("≈ ")) return <>{v}</>;
  return (
    <>
      <span className="mr-1 align-[0.12em] font-sans text-[0.6em] font-normal text-muted">≈</span>
      {v.slice(2)}
    </>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return <p className="label text-accent!">{children}</p>;
}

function SectionHead({ kicker, title, lead }: { kicker: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-14">
      <div>
        <Kicker>{kicker}</Kicker>
        <h2 className="display mt-3 text-[36px] leading-[1.04] sm:text-[48px]">{title}</h2>
      </div>
      {lead && <p className="max-w-md text-[15px] leading-relaxed text-muted lg:justify-self-end">{lead}</p>}
    </div>
  );
}

/* ---------------- hero + system map ---------------- */

function SystemMap() {
  const box = "grid content-start gap-1.5 rounded-xl border p-3.5";
  return (
    <div className="min-w-0 rounded-3xl border border-rule bg-paper p-4 shadow-card sm:p-5" role="group" aria-label="Tizim xaritasi">
      <p className="label">Tizim xaritasi</p>
      <div className="mt-3 grid gap-1 md:grid-cols-[minmax(0,1.5fr)_auto_minmax(0,1fr)_auto_minmax(0,0.9fr)] md:items-stretch">
        <div className={cn(box, "border-ink/30 bg-sheet")}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-muted">Brauzer · GitHub Pages</p>
          <p className="text-[14.5px] font-semibold leading-snug">Next.js statik sahifa</p>
          <ul className="grid gap-0.5 text-[12.5px] leading-snug text-muted">
            <li>baza: localStorage</li>
            <li>moslik, escrow, komissiya, 72 soat</li>
            <li>SHA-256 muhr (Web Crypto)</li>
          </ul>
          <p className="mt-1 rounded-md bg-ok-soft px-2 py-1 font-mono text-[10.5px] font-semibold text-ok">tarmoqsiz ishlaydi</p>
        </div>
        <span aria-hidden className="grid place-items-center py-0.5 text-center font-mono text-[10.5px] text-muted md:w-14">
          <span className="md:hidden">↓ 2 so‘rov</span>
          <span className="hidden md:inline">2 so‘rov →</span>
        </span>
        <div className={cn(box, "border-dashed border-ink/40 bg-paper")}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-muted">Cloudflare Worker</p>
          <p className="text-[14.5px] font-semibold leading-snug">AI proxy</p>
          <ul className="grid gap-0.5 text-[12.5px] leading-snug text-muted">
            <li>API kalit (secret)</li>
            <li>origin, hajm, IP limit</li>
          </ul>
        </div>
        <span aria-hidden className="grid place-items-center py-0.5 font-mono text-[14px] text-muted md:w-5">
          <span className="md:hidden">↓</span>
          <span className="hidden md:inline">→</span>
        </span>
        <div className={cn(box, "border-accent/50 bg-accent-soft")}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-accent">✦ Google Gemini</p>
          <p className="text-[14.5px] font-semibold leading-snug">3.1 Flash-Lite</p>
          <ul className="grid gap-0.5 text-[12.5px] leading-snug text-muted">
            <li>matn → JSON</li>
            <li>rasm → tech pack</li>
          </ul>
        </div>
      </div>
      <p className="mt-3 text-[12.5px] leading-snug text-muted">
        Pul, muhr va moslik hech qachon AI’ga bog‘liq emas: ular brauzerdagi qoida. Tarmoqqa faqat ikki AI so‘rovi chiqadi, AI ishlamasa offline parser
        ishlaydi.
      </p>
    </div>
  );
}

function TechHero() {
  const stats = [
    ["2", "AI vazifa: matn va rasm tahlili"],
    ["5", "deterministik qoida: moslik, escrow, muhr, 72 soat, komissiya"],
    ["0 so‘m", "hakaton davridagi server xarajati"],
    [`≈ ${Math.round(costSom(BRIEF_TOKENS))} so‘m`, "bitta buyurtma tahlili, to‘lovli tarifda"],
  ];
  return (
    <section className="pattern-paper border-b border-rule">
      <Wrap className="pb-12 pt-8 sm:pb-16 sm:pt-12">
        <div className="flex items-center justify-between gap-4 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted">
          <span>Texnologiya</span>
          <span className="hidden sm:inline">Ma’lumot va arxitektura</span>
          <span>MVP · 2026</span>
        </div>
        <div className="seam mt-3" />
        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] xl:items-center xl:gap-12">
          <div>
            <h1 className="display text-[44px] leading-[0.98] tracking-[-0.03em] sm:text-[68px]">
              Kirish → ishlov → <em className="font-normal">natija</em>
            </h1>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-muted">
              ANDOZA ichidan: ma’lumot qayerdan keladi, AI qayerda ishlaydi va qayerda <b className="font-semibold text-ink">ataylab ishlamaydi</b>, tizim
              nima qaytaradi va MVP qayerda tugaydi.
            </p>
            <nav aria-label="Sahifa bo‘limlari" className="mt-6 flex flex-wrap gap-1.5">
              {NAV.map(([id, t]) => (
                <a key={id} href={`#${id}`} className="inline-flex h-8 items-center rounded-full border border-rule bg-sheet px-3 text-[12.5px] font-medium text-ink hover:border-ink/40">
                  {t}
                </a>
              ))}
            </nav>
          </div>
          <SystemMap />
        </div>
        <div className="mt-12 grid grid-cols-2 border-t border-rule lg:grid-cols-4">
          {stats.map(([v, l], i) => (
            <div
              key={l}
              className={cn(
                "grid content-start gap-1.5 py-6",
                i % 2 === 1 && "border-l border-rule pl-4 sm:pl-8",
                i % 2 === 0 && i > 0 && "lg:border-l lg:border-rule lg:pl-8",
                i < 2 && "border-b border-rule lg:border-b-0",
                i % 2 === 0 && "pr-4",
              )}
            >
              <p className="display text-[34px] leading-none [font-variant-numeric:lining-nums] sm:text-[44px]">
                <Figure v={v ?? ""} />
              </p>
              <p className="text-[13px] leading-snug text-muted">{l}</p>
            </div>
          ))}
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- three flows ---------------- */

function FlowBlock({ code, title, line, where, children }: { code: string; title: string; line: string; where: string[]; children: ReactNode }) {
  return (
    <article className="grid gap-5 border-t-2 border-ink pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="label">Oqim {code}</p>
          <h3 className="display mt-1.5 text-[28px] leading-tight sm:text-[34px]">{title}</h3>
          <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-muted">{line}</p>
        </div>
        <p className="flex flex-wrap gap-1.5">
          {where.map((w) => (
            <span key={w} className="rounded-md border border-rule bg-sheet px-2 py-1 font-mono text-[10.5px] text-muted">
              {w}
            </span>
          ))}
        </p>
      </div>
      {children}
    </article>
  );
}

function Flows({ top }: { top?: TopMatch }) {
  return (
    <section id="oqimlar" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <SectionHead
          kicker="Uch oqim"
          title={
            <>
              Ma’lumot qanday <em className="font-normal">natijaga aylanadi</em>
            </>
          }
          lead="Ikki oqimda AI bor, uchinchisida yo‘q. Belgilar: ✦ AI — ehtimoliy tahlil, yashil blok — qat’iy qoida, to‘liq bo‘yalgan blok — foydalanuvchi oladigan natija."
        />
        <div className="mt-12 grid gap-14">
          <FlowBlock
            code="A"
            title="Bir jumladan buyurtma"
            line="Buyurtmachi tech pack tilini bilmasligi mumkin. U o‘z so‘zi bilan yozadi, tizim maydonlarni to‘ldiradi va mos dizaynerlarni saralaydi."
            where={["«Yangi buyurtma»", "lib/ai/heuristic.ts", "lib/match.ts"]}
          >
            <Flow label="Bir jumladan buyurtma oqimi" nodes={briefFlow(top)} />
          </FlowBlock>
          <FlowBlock
            code="B"
            title="Eskizdan tech pack"
            line="Dizayner eskiz yoki foto yuklaydi va bir necha soniyada tech pack qoralamasini oladi. Qolgan vaqt o‘lchamni tekshirishga ketadi, nolidan yozishga emas."
            where={["AI studiya", "Cloudflare Worker", "Gemini vision"]}
          >
            <Flow label="Eskizdan tech pack oqimi" nodes={TECHPACK_FLOW} />
          </FlowBlock>
          <FlowBlock
            code="C"
            title="Kafolatlangan bitim"
            line="AI yo‘q, faqat holat mashinasi. Har bosqich uch holatdan o‘tadi; pul va fayl shu holatga bog‘langan."
            where={["components/deal/plan.ts", "lib/rules.ts", "lib/sha256.ts"]}
          >
            <EscrowMachine />
          </FlowBlock>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- AI vs deterministic ---------------- */

function AiSplit() {
  const ai = [
    ["Matn tahlili (generatsiya)", "Bir jumladan buyurtma maydonlari va aniqlashtiruvchi savollar. Javob JSON schema bilan cheklangan."],
    ["Rasm tahlili (vision)", "Eskiz yoki fotodan tech pack qoralamasi: siluet, mato, rang, detallar, POM, BOM."],
  ];
  const rules = [
    ["Moslik formulasi", "40% ko‘nikma · 25% uslub · 20% reyting · 15% tajriba. Har ball sabab bilan ko‘rsatiladi."],
    ["Escrow 30/40/30", "Summa so‘mgacha bo‘linadi, yaxlitlash qoldig‘i oxirgi bosqichga. Jami doim aniq."],
    ["SHA-256 muhr va fayl qulfi", "Fayl bir bayt o‘zgarsa, xesh o‘zgaradi. Asl fayl to‘lovgacha ochilmaydi."],
    [`${AUTO_RELEASE_HOURS} soat qoidasi`, "Buyurtmachi javob bermasa, bosqich puli dizaynerga avtomatik o‘tadi."],
    ["Komissiya", `${STANDARD_FEE_PCT}% yoki ${REDUCED_FEE_PCT}%, faqat to‘lov dizaynerga o‘tganda ushlanadi. Buyurtmachi 0%.`],
  ];
  return (
    <section id="ai" className="scroll-mt-16 border-y border-rule bg-sheet">
      <Wrap className="py-16 sm:py-24">
        <SectionHead
          kicker="AI qayerda, qayerda emas"
          title={
            <>
              AI taklif qiladi, <em className="font-normal">qoida hal qiladi</em>
            </>
          }
          lead="Pul va mualliflik bahsida «AI shunday dedi» dalil emas. Formula va xeshni esa har kim qayta hisoblab tekshira oladi."
        />
        <div className="mt-10 grid gap-3 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="grid content-start gap-4 rounded-2xl border border-accent/40 bg-accent-soft p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-accent">✦ AI · ehtimoliy</p>
              <p className="font-mono text-[10.5px] text-muted">qoralama beradi</p>
            </div>
            <ul className="grid gap-4">
              {ai.map(([t, d]) => (
                <li key={t} className="border-t border-accent/25 pt-3">
                  <b className="block text-[16px] font-semibold">{t}</b>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted">{d}</span>
                </li>
              ))}
            </ul>
            <p className="rounded-xl bg-paper px-3.5 py-3 text-[13px] leading-snug">
              AI natijasi har doim <b className="font-semibold">tahrirlanadigan qoralama</b>: buyurtmachi maydonni o‘zgartiradi, texnolog POM’ni tasdiqlaydi.
            </p>
          </div>
          <div className="grid content-start gap-4 rounded-2xl border border-ok/40 bg-paper p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-ok">Qoida · deterministik</p>
              <p className="font-mono text-[10.5px] text-muted">tushuntiriladi va isbotlanadi</p>
            </div>
            <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {rules.map(([t, d]) => (
                <li key={t} className="border-t border-rule pt-3">
                  <b className="block text-[15px] font-semibold">{t}</b>
                  <span className="mt-1 block text-[13.5px] leading-relaxed text-muted">{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- data in / data out ---------------- */

const DATA: { what: string; from: string; where: string; out: string; ai?: boolean }[] = [
  { what: "Buyurtma matni", from: "Buyurtmachi, bir jumla", where: "Brauzer (localStorage)", out: "Maydonlar, savollar, byudjet taxmini, Top dizaynerlar", ai: true },
  { what: "Eskiz yoki foto", from: "Dizayner, AI studiyada", where: "Worker orqali Gemini’ga; saqlanmaydi, log yo‘q", out: "Tech pack qoralamasi: POM, BOM, detallar", ai: true },
  { what: "Dizayner profili", from: "Dizayner: ko‘nikma, uslub, ishlar; belgilar mahorat sinovidan", where: "Brauzer (localStorage)", out: "Moslik bali va sabablari" },
  { what: "Bosqich fayllari", from: "Dizayner topshiradi: JPG, PDF, DXF, ZPRJ", where: "Brauzer + SHA-256 xesh", out: "Muhr, suv belgili ko‘rinish, to‘lovdan keyin asl fayl" },
  { what: "Escrow summasi", from: "Buyurtmachi, «Tanlash» paytida", where: "Brauzer, demo pul", out: "30/40/30 bo‘linish, to‘lov tarixi, komissiya cheki" },
  { what: "Sharh va muddat", from: "Ikki tomon, bitim yakunida", where: "Brauzer (localStorage)", out: "Reyting (formulaning 20%), ochiq profil" },
  { what: "Do‘kon xaridi", from: "Xaridor", where: "Brauzer (localStorage)", out: "Litsenziya guvohnomasi: shaxsiy, tijorat, eksklyuziv" },
];

function DataTable() {
  const head = ["Ma’lumot", "Manba: kim kiritadi", "Qayerda turadi", "Tizim nima qaytaradi"];
  return (
    <section id="malumot" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <SectionHead
          kicker="Ma’lumot oqimi"
          title={
            <>
              Ma’lumot qayerdan keladi <em className="font-normal">va nima qaytadi</em>
            </>
          }
          lead="Har ma’lumotni foydalanuvchining o‘zi kiritadi. Tashqi baza yoki sotib olingan ro‘yxat yo‘q. ✦ belgisi: shu qatorda AI ishlaydi."
        />
        {/* md+: a real table */}
        <div className="mt-10 hidden overflow-hidden rounded-2xl border border-rule md:block">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="bg-sheet">
              <tr>
                {head.map((h) => (
                  <th key={h} scope="col" className="label px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DATA.map((r) => (
                <tr key={r.what} className="border-t border-rule align-top">
                  <th scope="row" className="w-[17%] px-4 py-3.5 font-semibold">
                    {r.what}
                    {r.ai && <span className="mt-1 block font-mono text-[11px] text-accent">✦ AI</span>}
                  </th>
                  <td className="px-4 py-3.5 text-muted">{r.from}</td>
                  <td className="px-4 py-3.5 font-mono text-[12px] text-muted">{r.where}</td>
                  <td className="px-4 py-3.5">{r.out}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* phones: one card per row */}
        <ul className="mt-8 grid gap-2.5 md:hidden">
          {DATA.map((r) => (
            <li key={r.what} className="rounded-2xl border border-rule bg-sheet p-4">
              <p className="text-[15px] font-semibold">
                {r.what}
                {r.ai && <span className="ml-1.5 font-mono text-[11px] text-accent">✦ AI</span>}
              </p>
              <dl className="mt-2 grid gap-1.5 text-[13px] leading-snug">
                {[
                  [head[1], r.from],
                  [head[2], r.where],
                  [head[3], r.out],
                ].map(([k, v]) => (
                  <div key={k} className="grid gap-0.5">
                    <dt className="label">{k}</dt>
                    <dd className="text-muted">{v}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}

/* ---------------- MVP limits ---------------- */

const LIMITS = [
  {
    t: "Baza brauzer xotirasida",
    now: "Har brauzer o‘z demo bazasiga ega (localStorage). Qurilmalar o‘rtasida sinxron yo‘q.",
    next: "Server baza va haqiqiy login.",
  },
  {
    t: "Pul demo",
    now: `Escrow 30/40/30, ${AUTO_RELEASE_HOURS} soat va komissiya mantig‘i to‘liq ishlaydi, lekin pul haqiqiy emas.`,
    next: "Litsenziyali to‘lov provayderi orqali escrow hisob.",
  },
  {
    t: "Proxy foydalanuvchini tanimaydi",
    now: "Login brauzerda, shuning uchun himoya: origin, hajm va IP bo‘yicha 12 so‘rov/daqiqa.",
    next: "Akkaunt bo‘yicha kvota: buyurtmachiga kuniga 10 ta, dizaynerga oyiga 10 ta tech pack.",
  },
  {
    t: "POM — qoralama",
    now: "AI o‘lchamlarni taxmin qiladi. Raqamni texnolog yoki dizayner tasdiqlaydi.",
    next: "Fabrikaning o‘z o‘lcham jadvali bilan avtomatik solishtirish.",
  },
  {
    t: "Katta fayllar",
    now: "400 KB gacha fayl brauzerda saqlanadi; kattasidan (10 MB gacha) nomi va SHA-256 xeshi qoladi.",
    next: "Fayl serverdagi obyekt xotirada, xesh o‘zgarmaydi.",
  },
  {
    t: "Bir rasm, bir so‘rov",
    now: "AI studiya bitta eskizni tahlil qiladi.",
    next: "Ko‘p rasmli kolleksiya va old/orqa ko‘rinish birga.",
  },
];

function MvpLimits() {
  return (
    <section id="mvp" className="scroll-mt-16 border-y border-rule bg-sheet">
      <Wrap className="py-16 sm:py-24">
        <SectionHead
          kicker="MVP chegaralari"
          title={
            <>
              Nima ishlaydi, <em className="font-normal">nima hali yo‘q</em>
            </>
          }
          lead="Hakaton MVP’si: butun mantiq ishlaydi, lekin infratuzilma ataylab sodda. Har chegara uchun keyingi qadam aniq."
        />
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIMITS.map((l, i) => (
            <li key={l.t} className="grid content-start gap-3 rounded-2xl border border-rule bg-paper p-5">
              <div className="flex items-baseline gap-3">
                <span className="display text-[26px] italic leading-none text-accent">0{i + 1}</span>
                <b className="text-[16px] font-semibold leading-snug">{l.t}</b>
              </div>
              <p className="grid gap-0.5 text-[13.5px] leading-snug">
                <span className="label text-warn!">Hozir</span>
                <span className="text-muted">{l.now}</span>
              </p>
              <p className="grid gap-0.5 text-[13.5px] leading-snug">
                <span className="label text-ok!">Keyingi qadam</span>
                <span>{l.next}</span>
              </p>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

/* ---------------- cost and who pays ---------------- */

function Cost() {
  const brief = costSom(BRIEF_TOKENS);
  const tech = costSom(TECHPACK_TOKENS);
  const dealFee = splitPayout(8_500_000, STANDARD_FEE_PCT).fee;
  const dealAi = 5 * tech + 3 * brief;
  const free = [
    ["GitHub Pages + Actions", "statik sayt va avtomatik build"],
    ["Cloudflare Workers Free", "kuniga 100\u00a0000 so‘rov"],
    ["Gemini API free tier", "kunlik limit bilan"],
  ];
  const perCall = [
    ["Bitta buyurtma tahlili", `≈ ${BRIEF_TOKENS.in.toLocaleString("ru-RU")} kirish + ${BRIEF_TOKENS.out} chiqish tokeni`, `≈ ${Math.round(brief)} so‘m`],
    ["Bitta tech pack", `≈ ${TECHPACK_TOKENS.in.toLocaleString("ru-RU")} kirish + ${TECHPACK_TOKENS.out.toLocaleString("ru-RU")} chiqish tokeni`, `≈ ${Math.round(tech)} so‘m`],
  ];
  const payers = [
    ["Buyurtmachi", "Bepul", "AI buyurtma tekin: u platformaga bitim olib keladi."],
    ["Dizayner", "Oyiga 10 ta", "tech pack qoralamasi bepul."],
    ["Dizayner Pro", "49\u00a0000 so‘m/oy", "ko‘proq tech pack (300 tagacha) va AI portfolio yordamchisi."],
  ];
  return (
    <section id="xarajat" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <SectionHead
          kicker="Xarajat va kim to‘laydi"
          title={
            <>
              AI tokenini <em className="font-normal">ANDOZA to‘laydi</em>
            </>
          }
          lead="Pul komissiyadan keladi. Buyurtmachi AI uchun ham, platforma uchun ham to‘lamaydi."
        />
        <div className="mt-10 grid gap-3 lg:grid-cols-3">
          <article className="grid content-start gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
            <p className="label">Hakaton davrida</p>
            <p className="display text-[56px] leading-none [font-variant-numeric:lining-nums]">0 so‘m</p>
            <ul className="grid gap-2.5">
              {free.map(([t, d]) => (
                <li key={t} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2 text-[14px] leading-snug">
                  <span aria-hidden className="text-ok">✓</span>
                  <span>
                    <b className="font-semibold">{t}</b>
                    <span className="text-muted"> · {d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="grid content-start gap-4 rounded-2xl border border-ink/25 bg-sheet p-5 shadow-soft sm:p-6">
            <p className="label">To‘lovli tarifda · Gemini 3.1 Flash-Lite</p>
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="display text-[40px] leading-none [font-variant-numeric:lining-nums]">${PRICE_IN.toFixed(2)}</span>
              <span className="text-[13px] text-muted">1M kirish tokeni</span>
              <span className="display text-[40px] leading-none [font-variant-numeric:lining-nums]">${PRICE_OUT.toFixed(2)}</span>
              <span className="text-[13px] text-muted">1M chiqish tokeni</span>
            </p>
            <ul className="grid gap-2">
              {perCall.map(([t, d, v]) => (
                <li key={t} className="flex items-baseline justify-between gap-3 border-t border-rule pt-2.5">
                  <span className="min-w-0">
                    <b className="block text-[14px] font-semibold">{t}</b>
                    <span className="font-mono text-[10.5px] text-muted">{d}</span>
                  </span>
                  <span className="display shrink-0 text-[24px] leading-none">
                    <Figure v={v ?? ""} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="font-mono text-[10.5px] text-muted">[taxminiy, 1 $ ≈ {USD_SOM.toLocaleString("ru-RU")} so‘m]</p>
          </article>

          <article className="grid content-start gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
            <p className="label">Tokenni kim to‘laydi</p>
            <ul className="grid gap-2.5">
              {payers.map(([who, v, d]) => (
                <li key={who} className="border-t border-rule pt-2.5 text-[13.5px] leading-snug">
                  <span className="flex items-baseline justify-between gap-2">
                    <b className="font-semibold">{who}</b>
                    <span className="font-mono text-[11px] font-semibold text-accent">{v}</span>
                  </span>
                  <span className="text-muted">{d}</span>
                </li>
              ))}
            </ul>
            <p className="rounded-xl bg-paper px-3.5 py-3 text-[13px] leading-snug">
              <span className="whitespace-nowrap">{som(8_500_000)}lik</span> bitimdan {STANDARD_FEE_PCT}% = <b className="whitespace-nowrap font-semibold">{som(dealFee)}</b>. Shu bitimga AI (5 tech pack + 3 buyurtma
              tahlili) ≈ {Math.round(dealAi)} so‘m, ya’ni komissiyaning {((dealAi / dealFee) * 100).toFixed(2).replace(".", ",")}%.
            </p>
          </article>
        </div>

        <div className="mt-3 flex gap-3 rounded-2xl border border-warn/40 bg-warn-soft p-4 text-[13.5px] leading-relaxed sm:p-5">
          <span aria-hidden className="font-mono font-semibold text-warn">!</span>
          <p>
            <b className="font-semibold">Mualliflik va maxfiylik.</b> Free tier’da Google yuborilgan kontentni o‘z mahsulotini yaxshilash uchun ishlatishi
            mumkin, shuning uchun hakatonda faqat demo rasmlar. Ishga tushganda to‘lovli tarif: kontent o‘qitishga ishlatilmaydi.{" "}
            <b className="font-semibold">Dizaynerning eskizi uning mulki.</b>
          </p>
        </div>
      </Wrap>
    </section>
  );
}

/* ---------------- stack ---------------- */

function Stack() {
  const stack = [
    ["Next.js 16", "statik eksport"],
    ["React 19", "interfeys"],
    ["Tailwind v4", "dizayn tizimi"],
    ["GitHub Pages + Actions", "hosting va build"],
    ["Cloudflare Workers", "AI proxy"],
    ["Google Gemini", "matn va vision"],
  ];
  return (
    <section id="stack" className="scroll-mt-16 border-t border-rule bg-ink text-sheet">
      <Wrap className="grid gap-8 py-14 sm:py-20 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:items-end">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-70">Stack</p>
          <h2 className="display mt-3 text-[34px] leading-[1.04] sm:text-[44px]">
            Server yo‘q, <em className="font-normal">kalit yashirin</em>
          </h2>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
          {stack.map(([t, d]) => (
            <li key={t} className="border-t border-sheet/25 pt-3">
              <b className="block text-[16px] font-semibold leading-snug">{t}</b>
              <span className="font-mono text-[11px] opacity-70">{d}</span>
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  );
}

/* ---------------- page ---------------- */

export function TechView() {
  const user = useSessionUser();
  const db = useDB();

  // live example for flow A: the best match for the seed's 500-piece dress order
  const brief = db.briefs.find((b) => b.id === "b_dress");
  const best = brief ? rankDesigners(brief, db)[0] : undefined;
  const bestUser = best && db.users.find((u) => u.id === best.designerId);
  const top: TopMatch | undefined = best && bestUser ? { name: plainName(bestUser.name), score: best.match.score, reason: best.match.reasons[0] } : undefined;

  return (
    <div className="min-h-screen overflow-x-clip">
      <LandingHeader user={user} sectionsAt={withBase("/")} />
      <main>
        <TechHero />
        <Flows top={top} />
        <AiSplit />
        <DataTable />
        <MvpLimits />
        <Cost />
        <Stack />
        <Wrap className="flex flex-wrap items-center justify-between gap-3 py-10 text-[13.5px]">
          <a href={`${withBase("/")}#jarayon`} className="font-semibold text-accent">
            ← Moda jarayonida ANDOZA: qaysi kuni, kim, nima
          </a>
          <Link href="/login" className="text-muted hover:text-ink">
            Demo: parolsiz kirish →
          </Link>
        </Wrap>
      </main>
      <LandingFooter sectionsAt={withBase("/")} />
    </div>
  );
}
