import type { Milestone } from "@/lib/types";
import { cn, som, stamp, shortHash } from "@/lib/format";
import { ledger } from "./plan";

// Deal visuals (server-safe, no hooks): the measuring-tape escrow, the authorship seal, star rating input.
// The tape is a physical object, so it uses the fixed specimen colours (--sw-*) that are identical in both themes.

const PAID_FILL = "color-mix(in srgb, var(--sw-green) 42%, transparent)";
const SUBMITTED_FILL = "repeating-linear-gradient(135deg, color-mix(in srgb, var(--sw-indigo) 26%, transparent) 0 6px, transparent 6px 12px)";

/** Cumulative start (%) of every segment, computed before render. */
function starts(items: Array<{ pct: number }>): number[] {
  return items.reduce<number[]>((acc, m, i) => [...acc, i === 0 ? 0 : acc[i - 1]! + items[i - 1]!.pct], []);
}

type TapeItem = Pick<Milestone, "id" | "title" | "pct" | "status"> & { amount?: number };

/** Big measuring tape for the contract workspace: printed centimetres, cut marks at every milestone, a pointer at the paid share. */
export function MeasuringTape({ milestones, total }: { milestones: Milestone[]; total: number }) {
  const { paid, held, paidPct } = ledger(milestones);
  const at = starts(milestones);
  const pointerAlign = paidPct <= 12 ? "left" : paidPct >= 88 ? "right" : "center";

  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-3 gap-2 sm:gap-6">
        <Figure label="Jami" value={total} />
        <Figure label="To‘landi" value={paid} tone="ok" />
        <Figure label="Escrow’da" value={held} tone="accent" />
      </dl>

      <div>
        <div
          className="tape h-[68px] shadow-soft sm:h-[76px]"
          role="img"
          aria-label={`Bosqichli to‘lov: ${milestones.map((m) => `${m.title} ${m.pct}% ${m.status === "paid" ? "to‘landi" : m.status === "submitted" ? "tekshiruvda" : "escrow’da"}`).join(", ")}`}
        >
          {/* printed numbers */}
          {Array.from({ length: 9 }, (_, i) => (i + 1) * 10).map((n) => (
            <span
              key={n}
              aria-hidden
              className={cn("absolute top-[15px] font-mono text-[10px] font-semibold text-on-tape/75", n % 20 !== 0 && "hidden sm:block")}
              style={{ left: `calc(${n}% + 3px)` }}
            >
              {n}
            </span>
          ))}
          {milestones.map((m, i) => {
            const left = at[i] ?? 0;
            const seg = (
              <div
                key={m.id}
                className="absolute inset-y-0 flex flex-col justify-end gap-0.5 overflow-hidden px-2 pb-2 text-on-tape sm:px-3"
                style={{
                  left: `${left}%`,
                  width: `${m.pct}%`,
                  background: m.status === "paid" ? PAID_FILL : m.status === "submitted" ? SUBMITTED_FILL : undefined,
                }}
              >
                <span className="flex items-baseline gap-1.5 font-mono text-[12px] font-semibold leading-none sm:text-[13px]">
                  {m.pct}%
                  {m.status === "paid" && <span aria-hidden>✓</span>}
                  {m.status === "submitted" && <span aria-hidden>●</span>}
                </span>
                <span className="hidden truncate text-[11.5px] font-semibold leading-tight sm:block">{m.title}</span>
              </div>
            );
            const cut =
              i > 0 ? (
                <span
                  key={`${m.id}-cut`}
                  aria-hidden
                  className="absolute -inset-y-1.5 z-10 w-0.5 rounded-full bg-on-tape"
                  style={{ left: `calc(${left}% - 1px)` }}
                />
              ) : null;
            return [cut, seg];
          })}
        </div>

        {/* pointer at the paid share */}
        <div className="relative mt-1 h-9">
          <div
            className={cn(
              "absolute top-0 flex flex-col",
              pointerAlign === "center" && "-translate-x-1/2 items-center",
              pointerAlign === "left" && "items-start",
              pointerAlign === "right" && "-translate-x-full items-end",
            )}
            style={{ left: `${paidPct}%` }}
          >
            <span aria-hidden className={cn("text-[11px] leading-none", paidPct > 0 ? "text-ok" : "text-muted")}>
              ▲
            </span>
            <span className={cn("mt-1 whitespace-nowrap font-mono text-[11.5px] font-semibold", paidPct > 0 ? "text-ok" : "text-muted")}>
              {paidPct === 0 ? "To‘lov hali yo‘q" : paidPct >= 100 ? "100% to‘landi" : `${paidPct}% to‘landi`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: number; tone?: "ok" | "accent" }) {
  return (
    <div className="min-w-0 border-l border-rule pl-2.5 first:border-l-0 first:pl-0 sm:pl-5">
      <dt className="label">{label}</dt>
      <dd
        className={cn(
          "display mt-1.5 truncate text-[18px] leading-none [font-variant-numeric:lining-nums_tabular-nums] min-[400px]:text-[20px] sm:text-[30px]",
          tone === "ok" ? "text-ok" : tone === "accent" ? "text-accent" : "",
        )}
      >
        {som(value).replace(" so‘m", "")}
      </dd>
      <span className="mt-1 block font-mono text-[10.5px] text-muted">so‘m</span>
    </div>
  );
}

/** Compact tape for lists: thin strip + paid / held figures. */
export function MiniTape({ milestones }: { milestones: Milestone[] }) {
  const { paid, held } = ledger(milestones);
  const at = starts(milestones);
  return (
    <div className="grid gap-2">
      <div className="relative h-3 overflow-hidden rounded-[4px] bg-tape" role="img" aria-label={`${som(paid)} to‘landi, ${som(held)} escrow’da`}>
        {milestones.map((m, i) => {
          const left = at[i] ?? 0;
          const el = (
            <span
              key={m.id}
              className="absolute inset-y-0"
              style={{
                left: `${left}%`,
                width: `${m.pct}%`,
                background: m.status === "paid" ? "var(--sw-green)" : m.status === "submitted" ? SUBMITTED_FILL : undefined,
              }}
            />
          );
          const cut = i > 0 ? <span key={`${m.id}-c`} className="absolute inset-y-0 w-[2px] bg-on-tape/70" style={{ left: `calc(${left}% - 1px)` }} /> : null;
          return [cut, el];
        })}
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 font-mono text-[11.5px] text-muted">
        <span>
          <b className="font-semibold text-ok">{som(paid)}</b> to‘landi
        </span>
        <span>
          <b className="font-semibold text-ink">{som(held)}</b> escrow’da
        </span>
      </div>
    </div>
  );
}

/** The 30 / 40 / 30 plan shown before a contract exists (Tanlash modal). */
export function PlanTape({ items }: { items: TapeItem[] }) {
  const at = starts(items);
  return (
    <div className="tape h-[42px]" role="img" aria-label={items.map((m) => `${m.title} ${m.pct}%`).join(", ")}>
      {items.map((m, i) => {
        const left = at[i] ?? 0;
        const el = (
          <span
            key={m.id}
            className="absolute inset-y-0 flex items-end px-2 pb-1.5 font-mono text-[11.5px] font-semibold text-on-tape"
            style={{ left: `${left}%`, width: `${m.pct}%` }}
          >
            {m.pct}%
          </span>
        );
        const cut = i > 0 ? <span key={`${m.id}-c`} aria-hidden className="absolute -inset-y-1 w-0.5 bg-on-tape" style={{ left: `calc(${left}% - 1px)` }} /> : null;
        return [cut, el];
      })}
    </div>
  );
}

/** Mualliflik muhri: timestamp + SHA-256 of the delivered file. */
export function Seal({ at, sha, className }: { at: string; sha: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-dashed border-accent/45 bg-accent-soft/50 px-3 py-2 font-mono text-[11.5px] text-ink",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-on-accent">
        <span aria-hidden>◆</span> Mualliflik muhri
      </span>
      <span>{stamp(at)}</span>
      <span title={sha} className="text-muted">
        SHA-256 <b className="font-semibold text-ink">{shortHash(sha)}</b>
      </span>
    </div>
  );
}

/** 1–5 stars as real radio buttons (works without JS). Checked star and every lower one fill. */
export function StarInput({
  name = "rating",
  defaultValue = 5,
  idPrefix,
  legend = "Baho",
}: {
  name?: string;
  defaultValue?: number;
  idPrefix: string;
  legend?: string;
}) {
  return (
    <fieldset>
      <legend className="label mb-1.5">{legend}</legend>
      <div className="flex flex-row-reverse justify-end gap-0.5 [&>input:checked~label]:text-warn [&>input:focus-visible+label]:outline-2 [&>input:focus-visible+label]:outline-offset-2 [&>input:focus-visible+label]:outline-accent [&>label:hover]:text-warn [&>label:hover~label]:text-warn">
        {[5, 4, 3, 2, 1].map((n) => [
          <input key={`i${n}`} type="radio" id={`${idPrefix}-${n}`} name={name} value={n} defaultChecked={n === defaultValue} className="sr-only" />,
          <label
            key={`l${n}`}
            htmlFor={`${idPrefix}-${n}`}
            className="cursor-pointer rounded-md px-0.5 text-[34px] leading-none text-rule transition-colors"
          >
            <span aria-hidden>★</span>
            <span className="sr-only">{n} yulduz</span>
          </label>,
        ])}
      </div>
    </fieldset>
  );
}

/** "Kutilmoqda / Tekshiruvda / To‘landi / Qaytarildi" pill. */
export function MilestoneStatus({ status, returned, auto }: { status: Milestone["status"]; returned?: boolean; auto?: boolean }) {
  const cls =
    status === "paid"
      ? "bg-ok-soft text-ok"
      : status === "submitted"
        ? "bg-accent-soft text-accent"
        : returned
          ? "bg-rose-soft text-rose"
          : "border border-rule text-muted";
  const text = status === "paid" ? (auto ? "✓ Avtomatik to‘landi" : "✓ To‘landi") : status === "submitted" ? "● Tekshiruvda" : returned ? "↺ Qaytarildi" : "○ Escrow’da";
  return <span className={cn("inline-flex h-7 items-center whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold leading-none", cls)}>{text}</span>;
}
