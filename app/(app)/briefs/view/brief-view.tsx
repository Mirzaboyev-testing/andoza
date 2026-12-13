"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { companyTrust, getCompany, getDesigner, type DesignerView } from "@/lib/queries";
import { PROPOSAL_LIMIT } from "@/lib/rules";
import { matchScore, rankDesigners } from "@/lib/match";
import { SectionHead } from "@/components/ui/primitives";
import { NotFoundView } from "@/components/ui/page-states";
import {
  BriefFacts,
  BriefHero,
  BriefScope,
  MatchCard,
  MyProposal,
  OwnerSummary,
  ProposalForm,
  ProposalRanking,
  ProposalSlots,
  ProposalsFull,
  Recommendations,
  TrustCard,
  VisitorNote,
  type RankedProposal,
} from "@/components/deal/brief-parts";

export function BriefView() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const user = useUser();
  const db = useDB();

  const brief = db.briefs.find((b) => b.id === id);
  if (!brief) return <NotFoundView title="Brief topilmadi" text="Havola eskirgan yoki bu brief demo nusxangizda yo‘q." href="/briefs" cta="Brieflarga" />;

  const company = getCompany(brief.companyId, db);
  const proposals = db.proposals.filter((p) => p.briefId === brief.id);
  const contract = db.contracts.find((c) => c.briefId === brief.id);
  const full = proposals.length >= PROPOSAL_LIMIT;
  const trust = company ? companyTrust(company.user.id, db) : undefined;
  const title = <title>{`${brief.title} · ANDOZA`}</title>;

  const back = (
    <Link href="/briefs" className="label mb-4 inline-flex items-center gap-1.5 hover:text-ink">
      ← Brieflar
    </Link>
  );

  /* ---------------- designer ---------------- */
  if (user.role === "designer") {
    const me = getDesigner(user.id, db);
    if (!me) return <NotFoundView title="Dizayner profili topilmadi" />;
    const match = matchScore(brief, me.profile, db);
    const mine = proposals.find((p) => p.designerId === user.id);
    const myContract = mine && contract?.proposalId === mine.id ? contract.id : undefined;

    return (
      <div>
        {title}
        {back}
        <BriefHero brief={brief} company={company} proposals={proposals.length} />
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr] lg:items-start">
          <div className="lg:col-start-2 lg:row-start-1">
            <MatchCard match={match} />
          </div>
          <div className="grid gap-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <BriefFacts brief={brief} kind={company?.profile.kind} />
            <BriefScope brief={brief} designer={me.profile} />
          </div>
          <div className="grid gap-5 lg:col-start-2 lg:row-start-2">
            {company && trust && <TrustCard company={company} trust={trust} />}
            {brief.status === "open" && !full && <ProposalSlots count={proposals.length} />}
            {mine ? (
              <MyProposal proposal={mine} contractId={myContract} />
            ) : brief.status === "open" && full ? (
              <ProposalsFull />
            ) : brief.status === "open" ? (
              <ProposalForm brief={brief} />
            ) : (
              <div className="rounded-2xl border border-dashed border-rule p-5 text-[13.5px] text-muted">
                Bu brief bo‘yicha dizayner tanlangan. Takliflar qabul qilinmaydi.{" "}
                <Link href="/briefs" className="font-semibold text-accent underline-offset-4 hover:underline">
                  Ochiq brieflar →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- owner (company or private customer) ---------------- */
  if (brief.companyId === user.id) {
    const balance = company?.profile.balance ?? 0;
    const ranked: RankedProposal[] = proposals
      .map((p) => {
        const d = getDesigner(p.designerId, db);
        return d ? { proposal: p, designer: d, match: matchScore(brief, d.profile, db) } : null;
      })
      .filter((x): x is RankedProposal => x !== null)
      .sort((a, b) => {
        const order = { accepted: 0, pending: 1, rejected: 2 } as const;
        return order[a.proposal.status] - order[b.proposal.status] || b.match.score - a.match.score;
      });

    const proposed = new Set(proposals.map((p) => p.designerId));
    const recs = rankDesigners(brief, db)
      .filter((r) => !proposed.has(r.designerId))
      .map((r) => ({ designer: getDesigner(r.designerId, db), match: r.match }))
      .filter((x): x is { designer: DesignerView; match: typeof x.match } => Boolean(x.designer))
      .slice(0, 3);
    const invited = new Set(
      db.notifications
        .filter((n) => n.href === `/briefs/view?id=${brief.id}` && n.text.includes("briefiga taklif qildi"))
        .map((n) => n.userId),
    );
    const top = ranked.find((x) => x.proposal.status === "pending");
    const contractDesigner = contract ? db.users.find((u) => u.id === contract.designerId) : undefined;

    return (
      <div>
        {title}
        {back}
        <BriefHero brief={brief} company={company} proposals={proposals.length} />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="min-w-0">
            <SectionHead className="mt-0!" title="Takliflar" action={<ProposalSlots count={proposals.length} />} />
            <p className="-mt-1.5 mb-4 text-[13px] text-muted">Moslik bo‘yicha saralangan. Har bir briefga {PROPOSAL_LIMIT} tagacha taklif qabul qilinadi.</p>
            <ProposalRanking brief={brief} items={ranked} balance={balance} contractId={contract?.id} />

            {brief.status === "open" && !full && (
              <>
                <SectionHead title="AI tavsiya qiladi" action={<span className="label">Hali taklif yubormagan</span>} />
                <p className="-mt-1.5 mb-4 text-[14px] text-muted">Brief talablariga eng mos, lekin hali taklif yubormagan dizaynerlar. Bir bosishda taklif qiling.</p>
                <Recommendations brief={brief} items={recs} invited={invited} />
              </>
            )}
          </div>
          <aside className="grid gap-5">
            <OwnerSummary
              brief={brief}
              balance={balance}
              proposals={proposals.length}
              best={top ? { name: top.designer.user.name, score: top.match.score } : undefined}
              contract={contract && contractDesigner ? { id: contract.id, designer: contractDesigner, done: contract.status === "completed" } : undefined}
            />
            {company && trust && <TrustCard company={company} trust={trust} own />}
            <BriefFacts brief={brief} compact kind={company?.profile.kind} />
            <BriefScope brief={brief} compact />
          </aside>
        </div>
      </div>
    );
  }

  /* ---------------- other companies: read-only ---------------- */
  return (
    <div>
      {title}
      {back}
      <BriefHero brief={brief} company={company} proposals={proposals.length} />
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="grid gap-5">
          <BriefFacts brief={brief} kind={company?.profile.kind} />
          <BriefScope brief={brief} />
        </div>
        <div className="grid gap-5">
          <VisitorNote company={company} proposals={proposals.length} />
          {company && trust && <TrustCard company={company} trust={trust} />}
        </div>
      </div>
    </div>
  );
}
