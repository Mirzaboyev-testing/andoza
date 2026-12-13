"use client";

import { forwardRef, useId, useState } from "react";
import { cn } from "@/lib/format";
import { passwordStrength } from "@/lib/auth";

// Form building blocks for the sign-in / sign-up screens.

export const authInput =
  "h-12 w-full rounded-xl border bg-sheet px-4 text-[15px] text-ink placeholder:text-muted/60 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10";

export function FieldError({ id, children }: { id: string; children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-[13px] font-medium text-rose">
      <span aria-hidden>!</span>
      {children}
    </p>
  );
}

type InputProps = React.ComponentProps<"input"> & { label: string; error?: string; hint?: React.ReactNode };

/** Labelled text input with an inline error. */
export const TextField = forwardRef<HTMLInputElement, InputProps>(function TextField({ label, error, hint, id, className, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fid} className="text-[13.5px] font-semibold">
        {label}
      </label>
      <input
        ref={ref}
        id={fid}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fid}-err` : undefined}
        className={cn(authInput, error ? "border-rose" : "border-rule", className)}
        {...rest}
      />
      {hint && !error && <p className="text-[12.5px] text-muted">{hint}</p>}
      <FieldError id={`${fid}-err`}>{error}</FieldError>
    </div>
  );
});

/** Password input with show/hide toggle and an optional strength meter. */
export const PasswordField = forwardRef<HTMLInputElement, InputProps & { meter?: boolean }>(function PasswordField(
  { label, error, hint, id, meter = false, value, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  const [shown, setShown] = useState(false);
  const strength = meter ? passwordStrength(String(value ?? "")) : null;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fid} className="text-[13.5px] font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={fid}
          type={shown ? "text" : "password"}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fid}-err` : undefined}
          className={cn(authInput, "pr-24", error ? "border-rose" : "border-rule")}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-controls={fid}
          className="absolute right-2 top-1/2 h-8 -translate-y-1/2 rounded-lg px-3 text-[12.5px] font-semibold text-muted transition hover:bg-paper hover:text-ink"
        >
          {shown ? "Yashirish" : "Ko‘rsatish"}
        </button>
      </div>
      {strength && String(value ?? "").length > 0 && (
        <div className="flex items-center gap-3" aria-live="polite">
          <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 rounded-full",
                  i <= strength.score ? (strength.score <= 1 ? "bg-rose" : strength.score === 2 ? "bg-warn" : "bg-ok") : "bg-rule",
                )}
              />
            ))}
          </div>
          <span className="w-24 text-right text-[12px] font-medium text-muted">{strength.label}</span>
        </div>
      )}
      {hint && !error && <p className="text-[12.5px] text-muted">{hint}</p>}
      <FieldError id={`${fid}-err`}>{error}</FieldError>
    </div>
  );
});

/** Toggle chip for multi-select lists (aria-pressed). */
export function ToggleChip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled && !on}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium transition disabled:opacity-40",
        on ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet text-ink hover:border-ink/40",
      )}
    >
      {on && <span aria-hidden>✓</span>}
      {children}
    </button>
  );
}
