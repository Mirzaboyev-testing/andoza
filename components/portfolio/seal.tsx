import Link from "next/link";
import type { Project, Stage, StageType } from "@/lib/types";
import { STAGE_LABEL, STAGE_ORDER } from "@/lib/labels";
import { cn } from "@/lib/format";
import { Art } from "@/components/art/art";

// Server-safe visuals for the Ko‘rsat module.

/** Round ink stamp: "Mualliflik muhri". Colour follows currentColor. */
export function SealStamp({ id, size = 64, mark = "✓", className }: { id: string; size?: number; mark?: string; className?: string }) {
  const path = `${id}-ring`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={cn("flex-none", className)} aria-hidden focusable="false">
      <defs>
        <path id={path} d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
      </defs>
      <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2.2 2.6" />
      <text className="font-mono" fontSize="8.2" fontWeight="600" fill="currentColor">
        <textPath href={`#${path}`} textLength="228" lengthAdjust="spacing">
          MUALLIFLIK MUHRI · ANDOZA · SHA-256 ·
        </textPath>
      </text>
      <text x="50" y="59" textAnchor="middle" className="font-display" fontSize="27" fill="currentColor">
        {mark}
      </text>
    </svg>
  );
}

/** 7 dots, one per stage: filled = sealed. */
export function StageDots({ done, className }: { done: Set<StageType>; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1", className)} role="img" aria-label={`${done.size} / ${STAGE_ORDER.length} bosqich muhrlangan`}>
      {STAGE_ORDER.map((t) => (
        <span
          key={t}
          title={STAGE_LABEL[t]}
          className={cn("h-2 w-2 rounded-full", done.has(t) ? "bg-accent" : "border border-ink/25")}
        />
      ))}
    </span>
  );
}

/** Project tile used on the designer profile (Loyihalar tab). */
export function ProjectCard({ project, stages, image }: { project: Project; stages: Stage[]; image?: string }) {
  const done = new Set(stages.map((s) => s.type));
  const approved = stages.some((s) => s.approvedBy);
  const full = done.size === STAGE_ORDER.length;
  return (
    <Link href={`/portfolio/view?id=${project.id}`} className="lift group block overflow-hidden rounded-2xl border border-rule bg-sheet">
      <div className="relative aspect-[4/3] overflow-hidden">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={project.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        ) : (
          <Art variant={project.cover} seed={project.id} src={project.photo} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-ink backdrop-blur">
          {project.season}
        </span>
        {approved ? (
          <span className="absolute right-3 top-3 rounded-full bg-ok-soft px-2.5 py-1 text-[11.5px] font-semibold text-ok">✓ Qabul qilingan</span>
        ) : full ? (
          <span className="absolute right-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 text-[11.5px] font-semibold text-accent backdrop-blur">
            To‘liq karta
          </span>
        ) : null}
      </div>
      <div className="p-4">
        <p className="label">{project.category}</p>
        <p className="display mt-1.5 text-[21px] leading-tight">{project.title}</p>
        <p className="mt-1 truncate text-[13px] text-muted">{project.client ?? "Shaxsiy loyiha"}</p>
        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-rule pt-3">
          <StageDots done={done} />
          <span className="font-mono text-[11.5px] text-muted">
            {done.size} / {STAGE_ORDER.length} bosqich
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Dashed "+" tile shown to the owner. */
export function NewProjectTile() {
  return (
    <Link
      href="/portfolio/new"
      className="pattern-paper group grid min-h-[300px] place-items-center rounded-2xl border-[1.5px] border-dashed border-rule p-6 text-center transition hover:border-accent/60"
    >
      <span className="grid justify-items-center gap-3">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-ink text-[26px] leading-none text-sheet transition group-hover:scale-105">+</span>
        <span className="display text-[21px]">Yangi jarayon kartasi</span>
        <span className="max-w-[220px] text-[13px] text-muted">7 bosqich: moodboard’dan lookbook’gacha. Har fayl muhrlanadi.</span>
      </span>
    </Link>
  );
}
