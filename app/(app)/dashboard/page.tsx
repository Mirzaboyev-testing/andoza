import type { Metadata } from "next";
import Link from "next/link";
import { readDB } from "@/lib/db";
import { requireUser } from "@/lib/session";
import {
  briefsOfCompany,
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
import type { DB, User } from "@/lib/types";
import { Art } from "@/components/art/art";
import { BriefCard, DesignerCard } from "@/components/cards/cards";
import { EscrowTape, StitchGrid, StyleDna } from "@/components/ui/data-viz";
import { ButtonLink, Card, Empty, SectionHead, Stat } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Umumiy ko‘rinish" };

const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

function greeting() {
  const now = new Date();
  const h = now.getHours();
  const hello = h < 11 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
  return { hello, date: `${WEEKDAYS[now.getDay()]}, ${now.getDate()}-${MONTHS[now.getMonth()]}` };
}

export default async function DashboardPage() {
  const user = await requireUser();
  const db = readDB();
  return user.role === "designer" ? <DesignerHome user={user} db={db} /> : <CompanyHome user={user} db={db} />;
}

function ActiveContracts({ userId, db, role }: { userId: string; db: DB; role: "designer" | "company" }) {
  const active = contractsOf(userId, db).filter((c) => c.status === "active");
  if (!active.length) return <Empty title="Faol shartnoma yo‘q">Taklif qabul qilinganda shartnoma shu yerda paydo bo‘ladi.</Empty>;
  return (
    <div className="grid gap-4">
      {active.map((c) => {
        const brief = db.briefs.find((b) => b.id === c.briefId);
        const other = db.users.find((u) => u.id === (role === "designer" ? c.companyId : c.designerId));
        return (
          <Link key={c.id} href={`/contracts/${c.id}`} className="lift block rounded-2xl border border-rule bg-sheet p-5">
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

  return (
    <div className="rise">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-accent!">{date}</p>
          <h1 className="display mt-2 text-[38px] leading-[1.05] sm:text-[44px]">
            {hello}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted">Bugun {good.length} ta brief sizga 70% dan yuqori mos keladi.</p>
        </div>
        <ButtonLink href="/portfolio/new" variant="solid">
          + Jarayon kartasi
        </ButtonLink>
      </header>

      {/* hero */}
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
          <Art variant={me.profile.covers[0] ?? "studio"} label="So‘nggi ish" sub="AW26" className="row-span-2 rounded-2xl" />
          <Art variant={me.profile.covers[1] ?? "ikat"} className="rounded-2xl" />
          <Art variant={me.profile.covers[2] ?? "pleat"} className="rounded-2xl" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Profil ko‘rishlar" value={me.profile.views.toLocaleString("ru-RU")} hint="↑ 18% shu oy" tone="ok" />
        <Stat label="Mos brieflar" value={good.length} hint={`${pendingProposals} ta taklifingiz kutilmoqda`} />
        <Stat label="Escrow’da" value={somShort(held).replace(" so‘m", "")} hint="so‘m, bosqich qabul qilinsa o‘tadi" tone="accent" />
        <Stat label="Reyting" value={me.rating ? me.rating.toString().replace(".", ",") : "—"} hint={`${me.reviewCount} sharh · ${me.profile.onTime}% muddatida`} />
      </div>

      <SectionHead title="Sizga mos brieflar" action={<Link href="/briefs" className="text-[13.5px] font-semibold text-accent">Hammasi →</Link>} />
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
            <Link href={`/designers/${user.slug}`} className="text-[13px] font-semibold text-accent">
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
  const proposals = db.proposals.filter((p) => briefs.some((b) => b.id === p.briefId) && p.status === "pending");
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
            {proposals.length ? `Brieflaringizga ${proposals.length} ta yangi taklif keldi.` : "Yangi brief e’lon qiling, mos dizaynerlar taklif yuboradi."}
          </p>
        </div>
        <ButtonLink href="/briefs/new" variant="solid">
          ✦ Yangi brief
        </ButtonLink>
      </header>

      <section className="relative mb-6 grid overflow-hidden rounded-3xl bg-ink text-sheet md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="grid content-center gap-4 p-7 sm:p-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Aqlli brief</p>
          <p className="display text-[34px] leading-[1.08] sm:text-[40px]">Bir jumla yozing. AI qolganini to‘ldiradi.</p>
          <p className="max-w-md rounded-2xl border border-sheet/20 px-4 py-3 text-[14.5px] italic opacity-85">
            «Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha.»
          </p>
          <div>
            <Link
              href={`/briefs/new?text=${encodeURIComponent("Bizga yozgi ayollar ko‘ylagi kerak, paxtadan, 500 dona, may oxirigacha tayyor bo‘lsin.")}`}
              className="inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink"
            >
              Brief yozish →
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
        <Stat label="Ochiq brieflar" value={open.length} hint={`${briefs.length} ta jami`} />
        <Stat label="Yangi takliflar" value={proposals.length} hint="ko‘rib chiqish kutilmoqda" tone="rose" />
        <Stat label="Escrow’da" value={somShort(held).replace(" so‘m", "")} hint="so‘m, bosqichlarga bo‘lingan" tone="accent" />
        <Stat label="Balans (demo)" value={somShort(me.profile.balance).replace(" so‘m", "")} hint="so‘m" />
      </div>

      <SectionHead title="Brieflaringiz" action={<Link href="/briefs" className="text-[13.5px] font-semibold text-accent">Hammasi →</Link>} />
      {briefs.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {briefs.slice(0, 3).map((b) => (
            <BriefCard key={b.id} brief={b} company={user} proposals={db.proposals.filter((p) => p.briefId === b.id).length} />
          ))}
        </div>
      ) : (
        <Empty title="Hali brief yo‘q" action={<ButtonLink href="/briefs/new">Birinchi briefni yozish</ButtonLink>}>
          Bir jumla yozing, AI uni to‘liq texnik topshiriqqa aylantiradi.
        </Empty>
      )}

      <SectionHead title="Faol shartnomalar" action={<Link href="/contracts" className="text-[13.5px] font-semibold text-accent">Barchasi →</Link>} />
      <ActiveContracts userId={user.id} db={db} role="company" />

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
