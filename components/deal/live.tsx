"use client";

import { useEffect, useSyncExternalStore } from "react";
import { releaseOverdue } from "@/lib/actions/deals";
import { AUTO_RELEASE_HOURS } from "@/lib/rules";
import { cn } from "@/lib/format";

// Live bits of the deal workspace: a shared clock, the auto-release countdown,
// and the effect that pays overdue milestones (never during render).

const TICK_MS = 15_000;

function subscribeClock(cb: () => void) {
  const t = window.setInterval(cb, TICK_MS);
  return () => window.clearInterval(t);
}
/** Current time rounded to the tick, so the snapshot is stable between ticks. */
const clockSnapshot = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

/** Re-renders every 15 s; 0 before hydration. */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, clockSnapshot, () => 0);
}

/** Pays overdue submitted milestones on mount and on every clock tick while the page is open. */
export function useReleaseOverdue(): void {
  const now = useNow();
  useEffect(() => {
    if (now) releaseOverdue(new Date(now));
  }, [now]);
}

/** "2 kun 23 soat" / "5 soat 12 daqiqa" / "14 daqiqa" */
function left(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d) return `${d} kun${h ? ` ${h} soat` : ""}`;
  if (h) return `${h} soat${m ? ` ${m} daqiqa` : ""}`;
  return `${m} daqiqa`;
}

/** Countdown + rule text for a submitted milestone (both parties see it). */
export function AutoReleaseCountdown({ at, role }: { at: string; role: "designer" | "company" }) {
  const now = useNow();
  const ms = new Date(at).getTime() - now;
  const total = AUTO_RELEASE_HOURS * 3_600_000;
  const pct = now ? Math.min(100, Math.max(0, ((total - ms) / total) * 100)) : 0;
  const urgent = now > 0 && ms < 12 * 3_600_000;

  return (
    <div className={cn("mt-4 rounded-xl border px-4 py-3", urgent && role === "company" ? "border-rose/40 bg-rose-soft" : "border-rule bg-paper")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className={cn("text-[13.5px] font-semibold", urgent && role === "company" ? "text-rose" : "text-ink")}>
          <span aria-hidden>◷ </span>
          {!now ? "Avtomatik to‘lov taymeri" : ms > 0 ? `Avtomatik to‘lov: ${left(ms)}dan keyin` : "Avtomatik to‘lov: hozir amalga oshadi"}
        </p>
        <span className="font-mono text-[11px] text-muted">{AUTO_RELEASE_HOURS} soat</span>
      </div>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-rule" aria-hidden>
        <span className={cn("block h-full rounded-full", urgent ? "bg-rose" : "bg-accent")} style={{ width: `${pct}%` }} />
      </span>
      <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
        Buyurtmachi {AUTO_RELEASE_HOURS} soat ichida qabul qilmasa yoki izoh bilan qaytarmasa, pul dizaynerga avtomatik o‘tadi.
      </p>
    </div>
  );
}
