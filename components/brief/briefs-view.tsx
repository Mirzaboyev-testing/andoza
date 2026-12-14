"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { briefsOfCompany, companyTrust, getDesigner, openBriefs, type CompanyTrust } from "@/lib/queries";
import { matchScore, rankDesigners } from "@/lib/match";
import { CATEGORIES, SKILL_LABEL } from "@/lib/labels";
import { cn } from "@/lib/format";
import { normalizeUz } from "@/lib/ai/heuristic";
import type { BriefStatus, DB, Proposal, Skill, User } from "@/lib/types";
import { Art } from "@/components/art/art";
import { ButtonLink, Empty, PageHeader, Stat } from "@/components/ui/primitives";
import { FeedFilters } from "./feed-filters";
import { FeedCard } from "./feed-card";
import { CompanyBriefCard, type Candidate } from "./company-card";
import { activeProposals } from "@/lib/rules";

// /briefs — role-aware: designers get the ranked feed, companies their own briefs.

type SP = { get(name: string): string | null };
const one = (sp: SP, key: string) => sp.get(key) ?? "";

export function BriefsView() {
  const user = useUser();
  const db = useDB();
  const sp = useSearchParams();
  const [now] = useState(() => new Date());
  return user.role === "designer" ? <DesignerFeed user={user} db={db} sp={sp} now={now} /> : <CompanyBriefs user={user} db={db} sp={sp} />;
}

/* ---------------- designer: "Sizga mos brieflar" ---------------- */
function DesignerFeed({ user, db, sp, now }: { user: User; db: DB; sp: SP; now: Date }) {
  const me = getDesigner(user.id, db);
  if (!me) return null;
  const q = one(sp, "q").slice(0, 80);
  const category = (CATEGORIES as readonly string[]).includes(one(sp, "category")) ? one(sp, "category") : "";
  const skill = Object.prototype.hasOwnProperty.call(SKILL_LABEL, one(sp, "skill")) ? (one(sp, "skill") as Skill) : "";
  const top = one(sp, "top") === "1";

  const all = openBriefs(db).map((b) => ({ b, m: matchScore(b, me.profile, db), company: db.users.find((u) => u.id === b.companyId) }));
  all.sort((x, y) => y.m.score - x.m.score);
  const strong = all.filter((x) => x.m.score >= 70).length;
  const needle = normalizeUz(q);
  const shown = all.filter(
    ({ b, m, company }) =>
      (!category || b.category === category) &&
      (!skill || b.skills.includes(skill)) &&
      (!top || m.score >= 70) &&
      (!needle || normalizeUz(`${b.title} ${b.category} ${b.fabric} ${company?.name ?? ""} ${b.skills.map((s) => SKILL_LABEL[s]).join(" ")}`).includes(needle)),
  );
  const proposedIds = new Set(db.proposals.filter((p) => p.designerId === user.id).map((p) => p.briefId));
  const trustCache = new Map<string, CompanyTrust>();
  const trustOf = (companyId: string) => {
    let t = trustCache.get(companyId);
    if (!t) trustCache.set(companyId, (t = companyTrust(companyId, db)));
    return t;
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Buyurtmalar tasmasi"
        title="Sizga mos buyurtmalar"
        description={
          <>
            {all.length} ta ochiq buyurtma, shundan <b className="font-semibold text-ink">{strong} tasi 70% dan yuqori</b> mos. Foiz mahorat pasporti,
            uslub DNK, reyting va tajribangizdan hisoblanadi.
          </>
        }
      />

      <FeedFilters initial={{ q, category, skill, top }} />

      <div className="mb-3 mt-5 flex items-baseline justify-between gap-3">
        <p className="label">
          {shown.length} ta natija · moslik bo‘yicha
        </p>
        <Link href={`/designers/view?slug=${user.slug}`} className="text-[13px] font-semibold text-accent">
          Moslikni oshirish →
        </Link>
      </div>

      {shown.length ? (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {shown.map(({ b, m, company }) => (
            <FeedCard
              key={b.id}
              brief={b}
              company={company}
              match={m}
              me={me.profile}
              proposed={proposedIds.has(b.id)}
              isNew={now.getTime() - new Date(b.createdAt).getTime() < 3 * 86400000}
              now={now}
              proposals={activeProposals(db.proposals, b.id).length}
              trust={trustOf(b.companyId)}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="Bu filtr bo‘yicha buyurtma yo‘q"
          action={
            <ButtonLink href="/briefs" variant="ghost">
              Filtrlarni tozalash
            </ButtonLink>
          }
        >
          Boshqa kategoriya yoki ko‘nikmani tanlang. Yangi buyurtmalar e’lon qilinganda sizga xabar keladi.
        </Empty>
      )}
    </div>
  );
}

/* ---------------- company: "Mening brieflarim" ---------------- */
const STATUS_TABS: { key: BriefStatus | "all"; label: string }[] = [
  { key: "all", label: "Hammasi" },
  { key: "open", label: "Ochiq" },
  { key: "in_progress", label: "Jarayonda" },
  { key: "closed", label: "Yopilgan" },
];

function CompanyBriefs({ user, db, sp }: { user: User; db: DB; sp: SP }) {
  const briefs = briefsOfCompany(user.id, db);
  const statusParam = one(sp, "status");
  const status = STATUS_TABS.some((t) => t.key === statusParam) ? (statusParam as BriefStatus | "all") : "all";
  const shown = status === "all" ? briefs : briefs.filter((b) => b.status === status);
  const count = (k: BriefStatus | "all") => (k === "all" ? briefs.length : briefs.filter((b) => b.status === k).length);
  const myProposals = db.proposals.filter((p) => briefs.some((b) => b.id === p.briefId));
  // "Yangi" = the pipeline's first stage (not yet looked at), not every pending application
  const isNew = (p: Proposal) => p.status === "pending" && (p.stage ?? "yangi") === "yangi";
  const newTotal = myProposals.filter(isNew).length;

  const rows = shown.map((b) => {
    const ps = db.proposals.filter((p) => p.briefId === b.id);
    const fresh = ps.filter(isNew).length;
    let candidate: Candidate | undefined;
    const accepted = ps.find((p) => p.status === "accepted");
    const scored = (accepted ? [accepted] : ps.filter((p) => p.status !== "rejected"))
      .map((p) => {
        const profile = db.designers.find((d) => d.userId === p.designerId);
        const u = db.users.find((x) => x.id === p.designerId);
        return profile && u ? { user: u, score: matchScore(b, profile, db).score } : null;
      })
      .filter((x): x is { user: User; score: number } => x !== null)
      .sort((x, y) => y.score - x.score);
    if (scored[0]) candidate = { ...scored[0], kind: accepted ? "chosen" : "proposal" };
    else if (b.status === "open") {
      const best = rankDesigners(b, db)[0];
      const u = best && db.users.find((x) => x.id === best.designerId);
      if (best && u) candidate = { user: u, score: best.match.score, kind: "ai" };
    }
    return { b, proposals: ps.length, fresh, candidate };
  });

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Buyurtmachi"
        title="Mening buyurtmalarim"
        description="Har bir buyurtma uchun arizalar moslik foizi bo‘yicha saralanadi. Tanlaganingizda pul escrow’ga tushadi."
        actions={
          <>
            <ButtonLink href={`/companies/view?slug=${user.slug}`} variant="ghost">
              Ochiq profilim
            </ButtonLink>
            <ButtonLink href="/briefs/new">✦ Yangi buyurtma</ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Ochiq" value={count("open")} hint="ariza qabul qilmoqda" tone="ok" />
        <Stat label="Yangi arizalar" value={newTotal} hint="hali ko‘rilmagan" tone="rose" />
        <Stat label="Jarayonda" value={count("in_progress")} hint="shartnoma faol" tone="accent" />
      </div>

      <nav aria-label="Holat bo‘yicha" className="-mx-4 mb-4 mt-7 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-1.5">
          {STATUS_TABS.map((t) => {
            const on = status === t.key;
            return (
              <li key={t.key}>
                <Link
                  href={t.key === "all" ? "/briefs" : `/briefs?status=${t.key}`}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition",
                    on ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet text-muted hover:border-ink/40 hover:text-ink",
                  )}
                >
                  {t.label}
                  <span className={cn("font-mono text-[11px]", on ? "text-sheet/70" : "text-muted")}>{count(t.key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {briefs.length === 0 ? (
        <section className="relative grid overflow-hidden rounded-3xl bg-ink text-sheet md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="grid content-center gap-4 p-7 sm:p-9">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Birinchi buyurtma</p>
            <p className="display text-[32px] leading-[1.08] sm:text-[38px]">Bir jumla yozing. AI qolganini to‘ldiradi.</p>
            <div>
              <Link href="/briefs/new" className="inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
                Buyurtma yozish →
              </Link>
            </div>
          </div>
          <div className="hidden grid-cols-2 grid-rows-2 gap-1.5 p-1.5 md:grid">
            <Art variant="silk" className="row-span-2 rounded-2xl" />
            <Art variant="paper" className="rounded-2xl" />
            <Art variant="ikat" className="rounded-2xl" />
          </div>
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <CompanyBriefCard key={r.b.id} brief={r.b} proposals={r.proposals} fresh={r.fresh} candidate={r.candidate} />
          ))}
          {shown.length === 0 && (
            <div className="sm:col-span-2 xl:col-span-3">
              <Empty title="Bu holatda buyurtma yo‘q">Boshqa holatni tanlang yoki yangi buyurtma e’lon qiling.</Empty>
            </div>
          )}
          <Link
            href="/briefs/new"
            className="pattern-paper group flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-rule p-6 text-center transition hover:border-ink/40"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-[20px] text-sheet transition group-hover:scale-105">✦</span>
            <span className="display text-[22px] leading-tight">Yangi buyurtma</span>
            <span className="max-w-[240px] text-[13px] text-muted">Bir jumla yozing — AI uni to‘liq texnik topshiriqqa aylantiradi.</span>
          </Link>
        </div>
      )}
    </div>
  );
}
