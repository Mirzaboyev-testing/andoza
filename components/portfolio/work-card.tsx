import Link from "next/link";
import type { ReactNode } from "react";
import type { WorkItem } from "@/lib/queries";
import { LEVEL_LABEL, STAGE_ORDER } from "@/lib/labels";
import { cn } from "@/lib/format";
import { Art } from "@/components/art/art";
import { Avatar } from "@/components/ui/primitives";
import { StageDots } from "./seal";

// One process card in the /works feed (Behance-style tile): photo, title,
// category, season, author and how much of the 7-stage process is sealed.

const plain = (name: string) => name.replace(/\s*\(demo\)\s*$/, "");

export function WorkCard({ w, action, className }: { w: WorkItem; action?: ReactNode; className?: string }) {
  const { project: p, designer: d } = w;
  const href = `/portfolio/view?id=${p.id}`;
  const done = new Set(w.stages.map((s) => s.type));
  return (
    <article className={cn("lift group flex flex-col overflow-hidden rounded-2xl border border-rule bg-sheet", className)}>
      <Link href={href} tabIndex={-1} aria-hidden className="relative block aspect-[4/5] overflow-hidden">
        {w.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.image} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <Art variant={p.cover} seed={p.id} src={p.photo} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink backdrop-blur">{p.season}</span>
        {w.approvedBy ? (
          <span className="absolute right-3 top-3 rounded-full bg-ok-soft px-2.5 py-1 text-[11.5px] font-semibold text-ok">✓ Buyurtmachi tasdiqlagan</span>
        ) : w.full ? (
          <span className="absolute right-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 text-[11.5px] font-semibold text-accent backdrop-blur">To‘liq karta</span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="label truncate">{p.category}</p>
        <h2 className="display mt-1.5 text-[21px] leading-tight">
          <Link href={href} className="underline-offset-4 hover:underline">
            {p.title}
          </Link>
        </h2>
        <p className={cn("mt-1 truncate text-[13px]", w.approvedBy ? "text-ok" : "text-muted")}>
          {w.approvedBy ? `✓ ${plain(w.approvedBy)} qabul qilgan` : p.client ? plain(p.client) : "Shaxsiy loyiha"}
        </p>

        <div className="mt-auto pt-3.5">
          <div className="flex items-center justify-between gap-3 border-t border-rule pt-3">
            <Link href={`/designers/view?slug=${d.user.slug}`} className="flex min-w-0 items-center gap-2.5 rounded-full">
              <Avatar name={d.user.name} id={d.user.id} hue={d.user.hue} size={32} />
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold leading-tight underline-offset-4 hover:underline">{d.user.name}</span>
                <span className="block truncate text-[11.5px] text-muted">
                  {LEVEL_LABEL[d.profile.level]} · <span className={d.profile.available ? "font-semibold text-ok" : ""}>{d.profile.available ? "● Buyurtma oladi" : "Band"}</span>
                </span>
              </span>
            </Link>
            <span className="grid flex-none justify-items-end gap-1">
              <StageDots done={done} />
              <span className="font-mono text-[11px] text-muted">
                {w.done}/{STAGE_ORDER.length} bosqich
              </span>
            </span>
          </div>
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </article>
  );
}
