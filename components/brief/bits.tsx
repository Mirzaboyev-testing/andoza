import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { DraftField } from "@/lib/ai/types";

// Small presentational pieces for the brief module (no hooks: usable on server and client).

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
