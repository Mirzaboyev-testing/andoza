import Link from "next/link";
import type { Brief, User } from "@/lib/types";
import { dayMonth, somRange } from "@/lib/format";
import { formatQty } from "@/lib/ai/draft";
import { Art } from "@/components/art/art";
import { Avatar, Ring } from "@/components/ui/primitives";
import { PROPOSAL_LIMIT } from "@/lib/rules";
import { StatusChip } from "./bits";

// Company "Mening brieflarim" card: status, proposals, best candidate.

export type Candidate = { user: User; score: number; kind: "chosen" | "proposal" | "ai" };

export function CompanyBriefCard({
  brief,
  proposals,
  fresh,
  candidate,
}: {
  brief: Brief;
  proposals: number;
  /** pending applications still in the pipeline's "Yangi" stage */
  fresh: number;
  candidate?: Candidate;
}) {
  return (
    <Link href={`/briefs/view?id=${brief.id}`} className="lift group flex flex-col overflow-hidden rounded-2xl border border-rule bg-sheet">
      <div className="relative">
        <Art variant={brief.cover} seed={brief.id} label={brief.category} sub={brief.season} className="h-32" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusChip status={brief.status} />
          {brief.aiFilled && (
            <span className="inline-flex h-7 items-center rounded-full bg-ink px-2.5 text-[12px] font-semibold text-sheet">✦ AI</span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="display text-[20px] leading-[1.15] group-hover:underline">{brief.title}</p>
          <p className="mt-1 font-mono text-[11.5px] text-muted">
            {formatQty(brief.quantity)} dona · {dayMonth(brief.deadline)} gacha · {somRange(brief.budgetFrom, brief.budgetTo)}
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-rule pt-3">
          <div className="flex-none">
            <p className="label">Arizalar</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="display text-[28px] leading-none">
                {proposals}
                <span className="text-[16px] text-muted">/{PROPOSAL_LIMIT}</span>
              </span>
              {fresh > 0 && <span className="text-[12px] font-semibold text-rose">{fresh} yangi</span>}
            </p>
          </div>
          {candidate ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="min-w-0 text-right">
                <p className="label">{candidate.kind === "chosen" ? "Tanlangan" : candidate.kind === "proposal" ? "Eng mos nomzod" : "AI tavsiyasi"}</p>
                <p className="mt-0.5 truncate text-[13px] font-semibold">{candidate.user.name}</p>
              </div>
              <span className="relative flex-none">
                <Avatar name={candidate.user.name} id={candidate.user.id} hue={candidate.user.hue} size={38} />
              </span>
              <Ring value={candidate.score} size="sm" />
            </div>
          ) : (
            <p className="text-right text-[12.5px] text-muted">Hali nomzod yo‘q</p>
          )}
        </div>
      </div>
    </Link>
  );
}
