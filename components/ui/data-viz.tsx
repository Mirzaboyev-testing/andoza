import type { Milestone, StyleShare } from "@/lib/types";
import { STYLE_LABEL } from "@/lib/labels";
import { som } from "@/lib/format";

// Small domain visuals shared across modules (server-safe).

/** "Tikuv izi" — 26 weeks × 7 days activity grid. */
export function StitchGrid({ activity, from = "AW26", to = "SS27" }: { activity: number[]; from?: string; to?: string }) {
  return (
    <div className="grid gap-2">
      <div className="stitch-grid" role="img" aria-label="Oxirgi 26 haftalik faollik">
        {activity.slice(0, 182).map((l, i) => (
          <i key={i} data-l={l} />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[11px] text-muted">
        <span>{from}</span>
        <span>{to}</span>
      </div>
    </div>
  );
}

const DNA_COLORS = ["var(--accent)", "var(--rose)", "var(--muted)", "var(--ok)"];

/** "Uslub DNK" — stacked bar + legend. */
export function StyleDna({ dna, compact = false }: { dna: StyleShare[]; compact?: boolean }) {
  return (
    <div className="grid gap-2.5">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {dna.map((x, i) => (
          <i key={x.style} style={{ flex: x.pct, background: DNA_COLORS[i % DNA_COLORS.length] }} />
        ))}
      </div>
      {!compact && (
        <ul className="grid gap-1 text-[13px]">
          {dna.map((x, i) => (
            <li key={x.style} className="flex items-center gap-2">
              <i className="h-2 w-2 rounded-[2px]" style={{ background: DNA_COLORS[i % DNA_COLORS.length] }} />
              {STYLE_LABEL[x.style]}
              <em className="ml-auto font-mono text-[12px] not-italic text-muted">{x.pct}%</em>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Bosqichli to‘lov as a tailor's measuring tape.
 * Shows each milestone's share; paid segments are tinted green, submitted ones striped.
 */
export function EscrowTape({ milestones, total }: { milestones: Milestone[]; total: number }) {
  const offsets = milestones.map((_, i) => milestones.slice(0, i).reduce((s, m) => s + m.pct, 0));
  const held = milestones.filter((m) => m.status !== "paid").reduce((s, m) => s + m.amount, 0);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="text-muted">Bosqichli to‘lov · platformada saqlanmoqda</span>
        <b className="[font-variant-numeric:tabular-nums]">{som(held)}</b>
      </div>
      <div className="tape" role="img" aria-label={milestones.map((m) => `${m.title} ${m.pct}% ${m.status}`).join(", ")}>
        {milestones.map((m, i) => {
          const left = offsets[i] ?? 0;
          const el = (
            <div
              key={m.id}
              className="absolute inset-y-0 flex items-end justify-center pb-1.5 font-mono text-[12px] font-semibold"
              style={{
                left: `${left}%`,
                width: `${m.pct}%`,
                background:
                  m.status === "paid"
                    ? "rgba(34,113,74,.30)"
                    : m.status === "submitted"
                      ? "repeating-linear-gradient(135deg, rgba(43,57,144,.18) 0 6px, transparent 6px 12px)"
                      : undefined,
              }}
            >
              {m.pct}%
            </div>
          );
          const cut =
            i > 0 ? (
              <span key={`${m.id}-cut`} className="absolute -inset-y-1 w-0.5 bg-on-tape" style={{ left: `calc(${left}% - 1px)` }} />
            ) : null;
          return [cut, el];
        })}
      </div>
      <div className="grid gap-2 text-[12.5px] sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: milestones.length }}>
        {milestones.map((m) => (
          <div key={m.id} className="grid min-w-0 gap-0.5">
            <b className="text-[13px]">{m.title}</b>
            <span className={m.status === "paid" ? "text-ok" : m.status === "submitted" ? "text-accent" : "text-muted"}>
              {m.status === "paid" ? "✓ To‘landi" : m.status === "submitted" ? "● Tekshiruvda" : "○ Kutilmoqda"} · {som(m.amount).replace(" so‘m", "")}
            </span>
          </div>
        ))}
      </div>
      <span className="sr-only">Jami {som(total)}</span>
    </div>
  );
}
