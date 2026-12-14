"use client";

import Link from "next/link";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import {
  briefsOfCompany,
  coverTiles,
  projectsOf,
  savedDesigners,
  contractsOf,
  getCompany,
  getDesigner,
  listDesigners,
  milestonesOf,
  openBriefs,
  profileStrength,
} from "@/lib/queries";
import { matchScore, rankDesigners } from "@/lib/match";
import { som, somShort } from "@/lib/format";
import { designerEarnings, feeRuleLine, type DesignerEarnings } from "@/lib/earnings";
import { FEE_REASON_LABEL, REDUCED_FEE_PCT, activeProposals } from "@/lib/rules";
import type { DB, User } from "@/lib/types";
import { Art } from "@/components/art/art";
import { BriefCard, CoverTileArt, DesignerCard } from "@/components/cards/cards";
import { EscrowTape, StitchGrid, StyleDna } from "@/components/ui/data-viz";
import { ButtonLink, Card, Empty, SectionHead, Stat } from "@/components/ui/primitives";

const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

function greeting() {
  const now = new Date();
  const h = now.getHours();
  const hello = h < 11 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
  return { hello, date: `${WEEKDAYS[now.getDay()]}, ${now.getDate()}-${MONTHS[now.getMonth()]}` };
}

export function DashboardView() {
  const user = useUser();
  const db = useDB();
  return user.role === "designer" ? <DesignerHome user={user} db={db} /> : <CompanyHome user={user} db={db} />;
}

type Step = { done: boolean; title: string; text: string; href: string; cta: string };

/** Onboarding checklist for fresh accounts. */
function GettingStarted({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section aria-labelledby="start-title" className="mb-6 rounded-3xl border border-rule bg-sheet p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="start-title" className="display text-[24px] leading-tight">
          Boshlash uchun {steps.length} qadam
        </h2>
        <span className="font-mono text-[12px] text-muted">
          {done} / {steps.length} bajarildi
        </span>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-rule">
        <span className="block h-full rounded-full bg-ok transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="grid gap-2.5 md:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.title} className={`flex min-w-0 items-start gap-3 rounded-2xl border p-3.5 ${s.done ? "border-transparent bg-ok-soft" : "border-rule"}`}>
            <span className={`grid h-7 w-7 flex-none place-items-center rounded-full font-mono text-[12px] font-semibold ${s.done ? "bg-ok text-sheet" : "bg-paper text-muted ring-1 ring-rule"}`}>
              {s.done ? "✓" : i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[14.5px] font-semibold ${s.done ? "text-ok" : ""}`}>{s.title}</span>
              <span className="block text-[13px] text-muted">{s.text}</span>
            </span>
            {!s.done && (
              <Link href={s.href} className="flex-none self-center rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-sheet hover:opacity-90">
                {s.cta}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function ActiveContracts({ userId, db, role }: { userId: string; db: DB; role: "designer" | "company" }) {
  const active = contractsOf(userId, db).filter((c) => c.status === "active");
  if (!active.length) return <Empty title="Faol shartnoma yo‘q">Ariza qabul qilinganda shartnoma shu yerda paydo bo‘ladi.</Empty>;
  return (
    <div className="grid gap-4">
      {active.map((c) => {
        const brief = db.briefs.find((b) => b.id === c.briefId);
        const other = db.users.find((u) => u.id === (role === "designer" ? c.companyId : c.designerId));
        return (
          <Link key={c.id} href={`/contracts/view?id=${c.id}`} className="lift block rounded-2xl border border-rule bg-sheet p-5">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <p className="display text-[21px] leading-tight">{brief?.title ?? "Shartnoma"}</p>
              <span className="text-[13px] text-muted">
                {other?.name} · jami {som(c.total)}
              </span>
            </div>
            <EscrowTape milestones={milestonesOf(c.id, db)} total={c.total} />
          </Link>
        );
      })}
    </div>
  );
}

/** Designer money after the ANDOZA commission (customers pay 0%). */
function EarningsCard({ e }: { e: DesignerEarnings }) {
  const short = (n: number) => somShort(n).replace(" so‘m", "");
  const stats: Array<{ label: string; value: string; hint: string; tone?: string }> = [
    { label: "Qo‘lingizga tegdi", value: short(e.paidNet), hint: `so‘m · ${e.paidMilestones} ta bosqich to‘langan`, tone: "text-ok" },
    {
      label: "Komissiya ushlandi",
      value: short(e.feeWithheld),
      hint: e.effectivePct === null ? "so‘m · hali to‘lov yo‘q" : `so‘m · o‘rtacha ${e.effectivePct.toString().replace(".", ",")}%`,
    },
    { label: "Escrow’da", value: short(e.escrowGross), hint: `so‘m · ≈ ${somShort(e.escrowNet)} sizga o‘tadi`, tone: "text-accent" },
    { label: "Komissiya stavkasi", value: `${e.basePct}%`, hint: `yangi mijoz bilan · ${FEE_REASON_LABEL[e.baseReason].toLowerCase()}` },
  ];
  const names = e.repeatCustomers.map((u) => u.name.replace(/\s*\(demo\)\s*$/, ""));
  return (
    <section aria-labelledby="earnings-title" className="mt-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="earnings-title" className="display text-[22px] leading-tight">
          Daromad
        </h2>
        <Link href="/contracts" className="text-[13px] font-semibold text-accent">
          Shartnomalar →
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule lg:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className="min-w-0 bg-sheet p-3.5">
            <dt className="label">{x.label}</dt>
            <dd className={`display mt-1.5 text-[26px] leading-none [font-variant-numeric:lining-nums_tabular-nums] ${x.tone ?? ""}`}>{x.value}</dd>
            <p className="mt-1.5 text-[11.5px] leading-snug text-muted">{x.hint}</p>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        {feeRuleLine()}
        {names.length > 0 &&
          ` ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` va yana ${names.length - 3} ta` : ""} bilan takroriy ishlaganingiz uchun ${REDUCED_FEE_PCT}%.`}
      </p>
    </section>
  );
}

/* ---------------- designer ---------------- */
function DesignerHome({ user, db }: { user: User; db: DB }) {
  const me = getDesigner(user.id, db);
  if (!me) return null;
  const { hello, date } = greeting();
  const strength = profileStrength(me, db);
  const ranked = openBriefs(db)
    .map((b) => ({ b, m: matchScore(b, me.profile, db) }))
    .sort((x, y) => y.m.score - x.m.score);
  const good = ranked.filter((x) => x.m.score >= 70);
  const myContracts = contractsOf(user.id, db);
  const held = myContracts
    .filter((c) => c.status === "active")
    .flatMap((c) => milestonesOf(c.id, db))
    .filter((m) => m.status !== "paid")
    .reduce((s, m) => s + m.amount, 0);
  const pendingProposals = db.proposals.filter((p) => p.designerId === user.id && p.status === "pending").length;
  const myProjects = projectsOf(user.id, db);
  // Hero mosaic: the latest own work (with its title and season), then the next ones; empty slots are drawings.
  const [heroMain, heroB, heroC] = coverTiles(myProjects, me.profile.covers, 3, db);
  const isNew = myProjects.length === 0;
  const earnings = designerEarnings(user.id, db);
  const steps: Step[] = [
    { done: true, title: "Hisob ochildi", text: "Profilingiz dizaynerlar katalogida ko‘rinadi", href: `/designers/view?slug=${user.slug}`, cta: "Profil" },
    { done: myProjects.length > 0, title: "Birinchi jarayon kartasi", text: "Eskizdan namunagacha bosqichlarni yuklang", href: "/portfolio/new", cta: "Qo‘shish" },
    { done: me.profile.verifiedSkills.length > 0, title: "Mahorat sinovi", text: "Pasportga birinchi ✓ belgini oling", href: "/jobs", cta: "Boshlash" },
    { done: db.proposals.some((p) => p.designerId === user.id), title: "Birinchi ariza", text: "Sizga mos buyurtmaga narx va muddat yuboring", href: "/briefs", cta: "Buyurtmalar" },
  ];

  return (
    <div className="rise">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-accent!">{date}</p>
          <h1 className="display mt-2 text-[38px] leading-[1.05] sm:text-[44px]">
            {hello}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted">Bugun {good.length} ta buyurtma sizga 70% dan yuqori mos keladi.</p>
        </div>
        <ButtonLink href="/portfolio/new" variant="solid">
          + Jarayon kartasi
        </ButtonLink>
      </header>

      {/* hero */}
      {isNew && <GettingStarted steps={steps} />}

      <section className="relative mb-6 grid overflow-hidden rounded-3xl bg-ink text-sheet md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid content-center gap-4 p-7 sm:p-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Profil kuchi</p>
          <p className="display text-[56px] leading-none">{strength.pct}%</p>
          <div className="max-w-sm">
            <span className="block h-1.5 overflow-hidden rounded-full bg-sheet/20">
              <span className="block h-full rounded-full bg-sheet" style={{ width: `${strength.pct}%` }} />
            </span>
          </div>
          <p className="max-w-md text-[15px] opacity-80">
            {strength.hint}. To‘liq jarayon kartalari kompaniyalarga mahoratingizni isbot qiladi va moslik foizini oshiradi.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/portfolio/new" className="inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
              Karta qo‘shish
            </Link>
            <Link href="/jobs" className="inline-flex h-10 items-center rounded-full border border-sheet/30 px-4 text-[13.5px] font-semibold">
              Mahorat sinovi
            </Link>
          </div>
        </div>
        <div className="hidden grid-cols-2 grid-rows-2 gap-1.5 p-1.5 md:grid">
          <CoverTileArt tile={heroMain ?? { variant: "studio" }} caption className="row-span-2 rounded-2xl" />
          <CoverTileArt tile={heroB ?? { variant: "ikat" }} className="rounded-2xl" />
          <CoverTileArt tile={heroC ?? { variant: "pleat" }} className="rounded-2xl" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Profil ko‘rishlar"
          value={me.profile.views.toLocaleString("ru-RU")}
          hint={me.profile.views > 0 ? "profil sahifangizni ko‘rganlar" : "Jarayon kartasi qo‘shsangiz ko‘payadi"}
        />
        <Stat label="Mos buyurtmalar" value={good.length} hint={`${pendingProposals} ta arizangiz kutilmoqda`} />
        <Stat label="Escrow’da" value={somShort(held).replace(" so‘m", "")} hint="so‘m, bosqich qabul qilinsa o‘tadi" tone="accent" />
        <Stat label="Reyting" value={me.rating ? me.rating.toString().replace(".", ",") : "—"} hint={`${me.reviewCount} sharh · ${me.profile.onTime}% muddatida`} />
      </div>

      <EarningsCard e={earnings} />

      <SectionHead title="Sizga mos buyurtmalar" action={<Link href="/briefs" className="text-[13.5px] font-semibold text-accent">Hammasi →</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ranked.slice(0, 3).map(({ b, m }) => (
          <BriefCard key={b.id} brief={b} company={db.users.find((u) => u.id === b.companyId)} match={m.score} />
        ))}
      </div>

      <SectionHead title="Faol shartnomalar" action={<Link href="/contracts" className="text-[13.5px] font-semibold text-accent">Barchasi →</Link>} />
      <ActiveContracts userId={user.id} db={db} role="designer" />

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="display text-[22px]">Tikuv izi</h2>
            <span className="label">26 hafta</span>
          </div>
          <StitchGrid activity={me.profile.activity} />
        </Card>
        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="display text-[22px]">Uslub DNK</h2>
            <Link href={`/designers/view?slug=${user.slug}`} className="text-[13px] font-semibold text-accent">
              Profil →
            </Link>
          </div>
          <StyleDna dna={me.profile.styleDna} />
        </Card>
      </div>
    </div>
  );
}

/* ---------------- company ---------------- */
function CompanyHome({ user, db }: { user: User; db: DB }) {
  const me = getCompany(user.id, db);
  if (!me) return null;
  const { hello, date } = greeting();
  const briefs = briefsOfCompany(user.id, db);
  const open = briefs.filter((b) => b.status === "open");
  // Pending = still in the pipeline; new = not opened yet (stage «yangi», the default).
  const proposals = db.proposals.filter((p) => briefs.some((b) => b.id === p.briefId) && p.status === "pending");
  const fresh = proposals.filter((p) => (p.stage ?? "yangi") === "yangi");
  const held = contractsOf(user.id, db)
    .filter((c) => c.status === "active")
    .flatMap((c) => milestonesOf(c.id, db))
    .filter((m) => m.status !== "paid")
    .reduce((s, m) => s + m.amount, 0);

  // recommended designers: best average match over this company's open briefs
  const designers = listDesigners(db);
  const scored = designers
    .map((d) => {
      const scores = open.map((b) => matchScore(b, d.profile, db).score);
      return { d, score: scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) : 0 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const firstOpen = open[0];
  const savedList = savedDesigners(user.id, db);
  const myContracts = contractsOf(user.id, db);
  const isNew = briefs.length === 0;
  const steps: Step[] = [
    { done: true, title: "Hisob ochildi", text: "Dizaynerlar sizning buyurtmalaringizni ko‘radi", href: "/designers", cta: "Dizaynerlar" },
    { done: briefs.length > 0, title: "Birinchi buyurtma", text: "Bir jumla yozing, AI qolganini to‘ldiradi", href: "/briefs/new", cta: "Yozish" },
    { done: db.proposals.some((p) => briefs.some((b) => b.id === p.briefId)), title: "Takliflarni oling", text: "Mos dizaynerlar narx va muddat yuboradi", href: "/designers", cta: "Taklif qilish" },
    { done: myContracts.length > 0, title: "Dizaynerni tanlang", text: "Pul escrow’ga tushadi, bosqichma-bosqich o‘tadi", href: "/briefs", cta: "Buyurtmalar" },
  ];
  const top = firstOpen ? rankDesigners(firstOpen, db)[0] : undefined;

  return (
    <div className="rise">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-accent!">{date}</p>
          <h1 className="display mt-2 text-[38px] leading-[1.05] sm:text-[44px]">
            {hello}, {user.name.replace(" (demo)", "")}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted">
            {fresh.length
              ? `Buyurtmalaringizga ${fresh.length} ta yangi ariza keldi.`
              : proposals.length
                ? `Buyurtmalaringizda ${proposals.length} ta faol ariza bor.`
                : "Yangi buyurtma e’lon qiling, mos dizaynerlar ariza yuboradi."}
          </p>
        </div>
        <ButtonLink href="/briefs/new" variant="solid">
          ✦ Yangi buyurtma
        </ButtonLink>
      </header>

      {isNew && <GettingStarted steps={steps} />}

      <section className="relative mb-6 grid overflow-hidden rounded-3xl bg-ink text-sheet md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid content-center gap-4 p-7 sm:p-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Aqlli buyurtma</p>
          <p className="display text-[34px] leading-[1.08] sm:text-[40px]">Bir jumla yozing. AI qolganini to‘ldiradi.</p>
          <p className="max-w-md rounded-2xl border border-sheet/20 px-4 py-3 text-[14.5px] italic opacity-85">
            «Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha.»
          </p>
          <div>
            <Link
              href={`/briefs/new?text=${encodeURIComponent("Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.")}`}
              className="inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink"
            >
              Buyurtma yozish →
            </Link>
          </div>
        </div>
        <div className="hidden grid-cols-2 grid-rows-2 gap-1.5 p-1.5 md:grid">
          <Art variant="silk" label="Yozgi ko‘ylak" sub="SS27" className="row-span-2 rounded-2xl" />
          <Art variant="paper" className="rounded-2xl" />
          <Art variant="ikat" className="rounded-2xl" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ochiq buyurtmalar" value={open.length} hint={`${briefs.length} ta jami`} />
        <Stat label="Yangi arizalar" value={fresh.length} hint={`${proposals.length} ta faol ariza`} tone={fresh.length ? "rose" : undefined} />
        <Stat label="Escrow’da" value={somShort(held).replace(" so‘m", "")} hint="so‘m, bosqichlarga bo‘lingan" tone="accent" />
        <Stat label="Balans (demo)" value={somShort(me.profile.balance).replace(" so‘m", "")} hint="so‘m" />
      </div>

      <SectionHead title="Buyurtmalaringiz" action={<Link href="/briefs" className="text-[13.5px] font-semibold text-accent">Hammasi →</Link>} />
      {briefs.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {briefs.slice(0, 3).map((b) => (
            <BriefCard key={b.id} brief={b} company={user} proposals={activeProposals(db.proposals, b.id).length} />
          ))}
        </div>
      ) : (
        <Empty title="Hali buyurtma yo‘q" action={<ButtonLink href="/briefs/new">Birinchi buyurtmani yozish</ButtonLink>}>
          Bir jumla yozing, AI uni to‘liq texnik topshiriqqa aylantiradi.
        </Empty>
      )}

      <SectionHead title="Faol shartnomalar" action={<Link href="/contracts" className="text-[13.5px] font-semibold text-accent">Barchasi →</Link>} />
      <ActiveContracts userId={user.id} db={db} role="company" />

      {savedList.length > 0 && (
        <>
          <SectionHead
            title="Saqlangan dizaynerlar"
            action={<span className="text-[13px] text-muted">{savedList.length} ta</span>}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {savedList.slice(0, 6).map((d) => (
              <DesignerCard key={d.user.id} d={d} />
            ))}
          </div>
        </>
      )}

      <SectionHead
        title="Siz uchun dizaynerlar"
        action={<Link href="/designers" className="text-[13.5px] font-semibold text-accent">Barcha dizaynerlar →</Link>}
      />
      {top && firstOpen && (
        <p className="-mt-1 mb-4 text-[14px] text-muted">
          «{firstOpen.title}» uchun eng mos: <b className="text-ink">{db.users.find((u) => u.id === top.designerId)?.name}</b> · {top.match.score}%
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {scored.map(({ d, score }) => (
          <DesignerCard key={d.user.id} d={d} match={score} />
        ))}
      </div>
    </div>
  );
}
