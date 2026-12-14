import Link from "next/link";
import type { BriefDraft, MatchPreview } from "@/lib/ai/types";
import { SKILL_LABEL } from "@/lib/labels";
import { cn, dayMonth, daysLeft, somRange } from "@/lib/format";
import { formatQty } from "@/lib/ai/draft";
import { Art } from "@/components/art/art";
import { Avatar, Card, Chip, Ring } from "@/components/ui/primitives";

// Live previews on the Smart Brief page: the brief card designers will see,
// and the designers the match formula picks for the current draft.

export function BriefPreview({ draft, companyName, now }: { draft: BriefDraft; companyName: string; now: Date }) {
  const left = draft.deadline ? daysLeft(draft.deadline, now) : 0;
  const sizes = draft.sizes.length > 1 ? `${draft.sizes[0]}–${draft.sizes[draft.sizes.length - 1]}` : (draft.sizes[0] ?? "—");
  return (
    <Card className="overflow-hidden">
      <Art variant={draft.cover} label={draft.category || "Kategoriya"} sub={draft.season} className="h-32" />
      <div className="grid gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className={cn("display text-[20px] leading-tight", !draft.title && "text-muted")}>{draft.title || "Buyurtma nomi"}</p>
          <Chip tone="ok" className="flex-none">
            ● Ochiq
          </Chip>
        </div>
        <p className="-mt-1 truncate text-[12.5px] text-muted">
          {companyName}
          {draft.deadline ? ` · ${dayMonth(draft.deadline)} gacha · ${left} kun` : ""}
        </p>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-paper p-3 font-mono text-[11.5px]">
          {[
            ["Mato", draft.fabric || "—"],
            ["Miqdor", draft.quantity ? `${formatQty(draft.quantity)} dona` : "—"],
            ["O‘lcham", sizes],
            ["Namuna", draft.sampleBy === "company" ? "O‘z sexi" : "Hamkor sex"],
            ["Mualliflik", draft.ipOwner === "dizayner" ? "Dizaynerda, buyurtmachiga litsenziya" : "To‘liq to‘lovdan keyin buyurtmachiga"],
          ].map(([k, v], i) => (
            <div key={k} className={cn("min-w-0", i === 4 && "col-span-2")}>
              <dt className="text-[10px] uppercase tracking-[0.08em] text-muted">{k}</dt>
              <dd className="truncate text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        {draft.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {draft.skills.slice(0, 4).map((s) => (
              <Chip key={s} tone="outline">
                {SKILL_LABEL[s]}
              </Chip>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-rule pt-3 font-mono text-[12px] text-muted">
          <span className="text-ink">{draft.budgetTo ? somRange(draft.budgetFrom || draft.budgetTo, draft.budgetTo) : "Byudjet —"}</span>
          <span>{draft.deliverables.length} ta ish</span>
        </div>
      </div>
    </Card>
  );
}

export function MatchList({ matches, refreshing }: { matches: MatchPreview[] | null; refreshing: boolean }) {
  return (
    <Card id="matches" className="scroll-mt-24 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="display text-[22px] leading-tight">Mos dizaynerlar</h2>
        <span className={cn("label flex items-center gap-1.5", refreshing && "text-accent!")} aria-live="polite">
          <span className={cn("h-1.5 w-1.5 rounded-full", refreshing ? "animate-pulse bg-accent" : "bg-ok")} aria-hidden />
          {refreshing ? "yangilanmoqda" : "jonli"}
        </span>
      </div>
      <p className="mt-1 font-mono text-[11px] text-muted">40% ko‘nikma · 25% uslub · 20% reyting · 15% tajriba</p>

      <ol className={cn("mt-4 grid gap-2.5 transition-opacity", refreshing && matches && "opacity-55")}>
        {matches
          ? matches.map((m, i) => (
              <li key={m.designerId}>
                <Link
                  href={`/designers/view?slug=${m.slug}`}
                  target="_blank"
                  rel="noopener"
                  className="group flex items-center gap-3 rounded-2xl border border-rule bg-paper p-3 transition hover:border-ink/30"
                >
                  <span className="relative flex-none">
                    <Avatar name={m.name} id={m.designerId} hue={m.hue} size={42} />
                    <span className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-sheet bg-ink font-mono text-[9.5px] font-semibold text-sheet">
                      {i + 1}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="display block truncate text-[17px] leading-tight group-hover:underline">{m.name}</span>
                    <span className="block truncate text-[12px] text-muted">{m.title}</span>
                    {m.reasons[0] && (
                      <span className={cn("mt-1 block truncate text-[12px]", m.reasons[0].startsWith("Yetishmaydi") ? "text-rose" : "text-ok")}>
                        {m.reasons[0].startsWith("Yetishmaydi") ? "! " : "✓ "}
                        {m.reasons[0]}
                      </span>
                    )}
                  </span>
                  <Ring value={m.score} size="sm" />
                </Link>
              </li>
            ))
          : [0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl border border-rule p-3" aria-hidden>
                <span className="h-[42px] w-[42px] flex-none animate-pulse rounded-full bg-rule" />
                <span className="grid flex-1 gap-1.5">
                  <span className="h-3 w-2/3 animate-pulse rounded bg-rule" />
                  <span className="h-2.5 w-1/2 animate-pulse rounded bg-rule" />
                </span>
                <span className="h-[38px] w-[38px] animate-pulse rounded-full bg-rule" />
              </li>
            ))}
      </ol>
      <p className="mt-4 border-t border-rule pt-3 text-[12.5px] leading-snug text-muted">
        E’lon qilinganda shu dizaynerlarga darhol xabar boradi. Ko‘nikma yoki uslubni o‘zgartirsangiz, ro‘yxat yangilanadi.
      </p>
    </Card>
  );
}

/** Compact strip for phones: shows the result near the top and links down to the full list. */
export function MatchStrip({ matches }: { matches: MatchPreview[] | null }) {
  if (!matches?.length) return null;
  const best = matches[0]!;
  return (
    <a href="#matches" className="flex items-center gap-3 rounded-2xl border border-rule bg-sheet p-3 lg:hidden">
      <span className="flex -space-x-2.5">
        {matches.map((m) => (
          <Avatar key={m.designerId} name={m.name} id={m.designerId} hue={m.hue} size={34} className="ring-2 ring-sheet" />
        ))}
      </span>
      <span className="min-w-0 flex-1 text-[13px] leading-snug">
        <b className="font-semibold text-ink">{matches.length} ta mos dizayner</b>
        <span className="block truncate text-muted">
          eng yuqori: {best.name.split(" ")[0]} · {best.score}%
        </span>
      </span>
      <span className="text-[13px] font-semibold text-accent">Ko‘rish ↓</span>
    </a>
  );
}
