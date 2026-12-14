import Link from "next/link";
import type { Brief, DesignerProfile, User } from "@/lib/types";
import type { MatchResult } from "@/lib/match";
import type { CompanyTrust } from "@/lib/queries";
import { SKILL_LABEL } from "@/lib/labels";
import { dayMonth, daysLeft, somRange } from "@/lib/format";
import { formatQty } from "@/lib/ai/draft";
import { Art } from "@/components/art/art";
import { Chip, Ring } from "@/components/ui/primitives";
import { ProposalMeter, TrustChip } from "./bits";

// Designer feed card: match ring, top reasons, budget / deadline / volume,
// customer trust and proposal slots. The title link stretches over the card,
// so the customer name can be its own link (no nested <a>).

export function FeedCard({
  brief,
  company,
  match,
  me,
  proposed,
  isNew,
  now,
  proposals,
  trust,
}: {
  brief: Brief;
  company?: User;
  match: MatchResult;
  me: DesignerProfile;
  proposed: boolean;
  isNew: boolean;
  now: Date;
  proposals: number;
  trust: CompanyTrust;
}) {
  const left = daysLeft(brief.deadline, now);
  return (
    <article className="lift group relative flex min-w-0 flex-col rounded-2xl border border-rule bg-sheet p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <Art variant={brief.cover} seed={brief.id} className="h-16 w-16 flex-none rounded-xl sm:h-[72px] sm:w-[72px]" />
        <div className="min-w-0 flex-1">
          {(isNew || proposed || brief.aiFilled) && (
            <div className="mb-1.5 flex flex-wrap gap-1.5">
              {proposed && (
                <Chip tone="ok" className="h-6 text-[11.5px]">
                  ✓ Ariza yuborilgan
                </Chip>
              )}
              {isNew && !proposed && (
                <Chip tone="rose" className="h-6 text-[11.5px]">
                  Yangi
                </Chip>
              )}
              {brief.aiFilled && <span className="label self-center text-accent!">✦ AI buyurtma</span>}
            </div>
          )}
          <h3 className="display text-[19px] leading-[1.15] sm:text-[21px]">
            <Link
              href={`/briefs/view?id=${brief.id}`}
              className="underline-offset-4 after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:underline"
            >
              {brief.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-[12.5px] text-muted">
            {company ? (
              <Link href={`/companies/view?slug=${company.slug}`} className="relative z-10 font-medium text-ink underline-offset-2 hover:underline">
                {company.name}
              </Link>
            ) : (
              "Buyurtmachi"
            )}{" "}
            · {brief.category} · {brief.season}
          </p>
        </div>
        <Ring value={match.score} />
      </div>

      <ul className="mt-3.5 grid gap-1 text-[13px] leading-snug">
        {match.reasons.slice(0, 2).map((r) => {
          const miss = r.startsWith("Yetishmaydi");
          return (
            <li key={r} className={miss ? "text-rose" : "text-ink"}>
              <span aria-hidden className={miss ? "mr-1.5" : "mr-1.5 text-ok"}>
                {miss ? "!" : "✓"}
              </span>
              {r}
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {brief.skills.map((s) =>
          me.verifiedSkills.includes(s) ? (
            <Chip key={s} tone="ok">
              ✓ {SKILL_LABEL[s]}
            </Chip>
          ) : (
            <Chip key={s} tone="outline">
              {SKILL_LABEL[s]}
            </Chip>
          ),
        )}
      </div>

      <div className="min-h-3.5 grow" aria-hidden />
      <dl className="grid grid-cols-3 gap-2 border-t border-rule pt-3 font-mono text-[12px]">
        <div className="min-w-0">
          <dt className="label">Byudjet</dt>
          <dd className="mt-0.5 text-ink">{somRange(brief.budgetFrom, brief.budgetTo)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="label">Muddat</dt>
          <dd className="mt-0.5 text-ink">
            {dayMonth(brief.deadline)}
            <span className={left <= 30 ? "block text-rose" : "block text-muted"}>{left > 0 ? `${left} kun qoldi` : "muddat o‘tgan"}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="label">Hajm</dt>
          <dd className="mt-0.5 text-ink">
            {formatQty(brief.quantity)} dona
            <span className="block truncate text-muted">{brief.fabric}</span>
          </dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <TrustChip trust={trust} />
        <ProposalMeter count={proposals} />
      </div>
    </article>
  );
}
