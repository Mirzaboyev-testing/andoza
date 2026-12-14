import Link from "next/link";
import type { Brief, User } from "@/lib/types";
import type { CoverTile, DesignerView } from "@/lib/queries";
import { LEVEL_LABEL, SKILL_LABEL } from "@/lib/labels";
import { dayMonth, somRange } from "@/lib/format";
import { Art } from "@/components/art/art";
import { Avatar, Chip, Ring } from "@/components/ui/primitives";

// Shared cards used on several pages (dashboard, discover, feeds).

/**
 * One cover-mosaic tile: the designer's own work (its photo, uploaded image or cover pool,
 * seeded by the project id), or a plain drawing when there is no work for this slot.
 */
export function CoverTileArt({ tile, caption = false, className }: { tile: CoverTile; caption?: boolean; className?: string }) {
  const p = tile.project;
  return (
    <Art
      variant={tile.variant}
      seed={p?.id}
      src={p?.photo}
      image={tile.image}
      photo={Boolean(p)}
      label={caption ? p?.title : undefined}
      sub={caption ? p?.season : undefined}
      className={className}
    />
  );
}

export function DesignerCard({ d, match }: { d: DesignerView; match?: number }) {
  const [a, b, c] = d.tiles;
  return (
    <Link href={`/designers/view?slug=${d.user.slug}`} className="lift group block overflow-hidden rounded-2xl border border-rule bg-sheet">
      <div className="grid h-36 grid-cols-[1.5fr_1fr] grid-rows-2 gap-1 p-1">
        <CoverTileArt tile={a ?? { variant: "studio" }} className="row-span-2 rounded-xl" />
        <CoverTileArt tile={b ?? { variant: "ikat" }} className="rounded-xl" />
        <CoverTileArt tile={c ?? { variant: "pleat" }} className="rounded-xl" />
      </div>
      <div className="p-4 pt-3">
        <div className="flex items-center gap-3">
          <Avatar name={d.user.name} id={d.user.id} hue={d.user.hue} size={42} />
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
            <span className={d.profile.available ? "font-semibold text-ok" : ""}>{d.profile.available ? "● Buyurtma oladi" : "Band"}</span>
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
          <span>{proposals !== undefined ? `${proposals} ariza` : brief.season}</span>
        </div>
      </div>
    </Link>
  );
}
