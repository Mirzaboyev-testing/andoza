import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { DraftField } from "@/lib/ai/types";
import type { CompanyTrust } from "@/lib/queries";
import { PROPOSAL_LIMIT } from "@/lib/rules";

// Small presentational pieces for the brief module (no hooks).

export const FIELD_LABEL: Record<DraftField, string> = {
  title: "Nomi",
  category: "Kategoriya",
  season: "Mavsum",
  fabric: "Mato",
  quantity: "Miqdor",
  sizes: "O‘lchamlar",
  deadline: "Muddat",
  deliverables: "Ishlar",
  budgetFrom: "Byudjet",
  budgetTo: "Byudjet",
  skills: "Ko‘nikmalar",
  styles: "Uslub",
  sampleBy: "Namuna",
  ipOwner: "Mualliflik",
  cover: "Muqova",
};

/** "✦ AI" — marks a value the AI filled in and the company has not changed yet. */
export function AiBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[18px] items-center gap-0.5 rounded-full bg-accent-soft px-1.5 font-mono text-[9.5px] font-semibold normal-case tracking-[0.04em] text-accent",
        className,
      )}
      title="AI to‘ldirdi"
    >
      ✦ AI
    </span>
  );
}

export function ToggleChip({
  on,
  onClick,
  children,
  tone = "accent",
  className,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
  tone?: "accent" | "ink";
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition active:scale-[.98]",
        on
          ? tone === "ink"
            ? "border-ink bg-ink text-sheet"
            : "border-accent bg-accent-soft text-accent"
          : "border-rule bg-sheet text-muted hover:border-ink/40 hover:text-ink",
        className,
      )}
    >
      {on && <span aria-hidden>✓</span>}
      {children}
    </button>
  );
}

export function StatusChip({ status, className }: { status: "open" | "in_progress" | "closed"; className?: string }) {
  const map = {
    open: "bg-ok-soft text-ok",
    in_progress: "bg-accent-soft text-accent",
    closed: "bg-sheet text-muted border border-rule",
  } as const;
  const text = { open: "● Ochiq", in_progress: "Jarayonda", closed: "Yopilgan" } as const;
  return (
    <span className={cn("inline-flex h-7 items-center rounded-full px-2.5 text-[12.5px] font-semibold", map[status], className)}>{text[status]}</span>
  );
}

/** Customer payment-discipline chip, from companyTrust(). */
export function TrustChip({ trust, className }: { trust: CompanyTrust; className?: string }) {
  const base = "inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold";
  if (trust.payOnTimePct === null)
    return <span className={cn(base, "border border-rule font-medium text-muted", className)}>Yangi buyurtmachi</span>;
  const good = trust.payOnTimePct >= 90;
  return (
    <span className={cn(base, good ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn", className)} title={`${trust.paidMilestones} ta bosqich to‘langan`}>
      {good ? "✓ " : ""}To‘lov intizomi {trust.payOnTimePct}%
    </span>
  );
}

/** "3 / 5 taklif" with five ticks; a brief closes for proposals at PROPOSAL_LIMIT. */
export function ProposalMeter({ count, className }: { count: number; className?: string }) {
  const full = count >= PROPOSAL_LIMIT;
  return (
    <span className={cn("inline-flex items-center gap-2 font-mono text-[11.5px]", full ? "text-rose" : "text-muted", className)}>
      <span aria-hidden className="flex gap-[3px]">
        {Array.from({ length: PROPOSAL_LIMIT }, (_, i) => (
          <i key={i} className={cn("h-2.5 w-1.5 rounded-[2px]", i < count ? (full ? "bg-rose" : "bg-ink") : "bg-rule")} />
        ))}
      </span>
      {full ? "Takliflar to‘ldi" : `${Math.min(count, PROPOSAL_LIMIT)} / ${PROPOSAL_LIMIT} taklif`}
    </span>
  );
}
