import Link from "next/link";
import type { Brief, User } from "@/lib/types";
import type { DesignerView } from "@/lib/queries";
import { LEVEL_LABEL, SKILL_LABEL } from "@/lib/labels";
import { dayMonth, somRange } from "@/lib/format";
import { Art } from "@/components/art/art";
import { Avatar, Chip, Ring } from "@/components/ui/primitives";

// Shared cards used on several pages (dashboard, discover, feeds).

export function DesignerCard({ d, match }: { d: DesignerView; match?: number }) {
  const [a, b, c] = d.profile.covers;
  return (
    <Link href={`/designers/view?slug=${d.user.slug}`} className="lift group block overflow-hidden rounded-2xl border border-rule bg-sheet">
      <div className="grid h-36 grid-cols-[1.5fr_1fr] grid-rows-2 gap-1 p-1">
        <Art variant={a ?? "studio"} seed={`${d.user.id}-a`} className="row-span-2 rounded-xl" />
        <Art variant={b ?? "ikat"} seed={`${d.user.id}-b`} className="rounded-xl" />
        <Art variant={c ?? "pleat"} seed={`${d.user.id}-c`} className="rounded-xl" />
      </div>
      <div className="p-4 pt-3">
        <div className="flex items-center gap-3">
          <Avatar name={d.user.name} hue={d.user.hue} size={42} />
          <div className="min-w-0 flex-1">
            <p className="display truncate text-[19px] leading-tight">{d.user.name}</p>
            <p className="truncate text-[12.5px] text-muted">{d.profile.title}</p>
          </div>
          {match !== undefined && <Ring value={match} size="sm" />}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {d.profile.verifiedSkills.slice(0, 3).map((s) => (
            <Chip key={s} tone="ok">
              ✓ {SKILL_LABEL[s]}
            </Chip>
          ))}
        </div>
        <div className="mt-3.5 flex items-center justify-between border-t border-rule pt-3 text-[12.5px] text-muted">
          <span>
            {d.user.city} · {LEVEL_LABEL[d.profile.level]}
          </span>
          <span className="flex items-center gap-2">
            {d.rating > 0 && <span className="text-ink">★ {d.rating.toString().replace(".", ",")}</span>}
            <span className={d.profile.available ? "font-semibold text-ok" : ""}>{d.profile.available ? "● Bo‘sh" : "Band"}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BriefCard({ brief, company, match, proposals }: { brief: Brief; company?: User; match?: number; proposals?: number }) {
  return (
    <Link href={`/briefs/view?id=${brief.id}`} className="lift group block overflow-hidden rounded-2xl border border-rule bg-sheet">
      <Art variant={brief.cover} seed={brief.id} className="h-24" />
      <div className="grid gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug">{brief.title}</p>
            <p className="mt-0.5 truncate text-[12.5px] text-muted">
              {company?.name ?? "Buyurtmachi"} · {dayMonth(brief.deadline)} gacha
            </p>
          </div>
          {match !== undefined && <Ring value={match} />}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {brief.skills.slice(0, 3).map((s) => (
            <Chip key={s} tone="outline">
              {SKILL_LABEL[s]}
            </Chip>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-rule pt-3 font-mono text-[12px] text-muted">
          <span className="text-ink">{somRange(brief.budgetFrom, brief.budgetTo)}</span>
          <span>{proposals !== undefined ? `${proposals} taklif` : brief.season}</span>
        </div>
      </div>
    </Link>
  );
}
