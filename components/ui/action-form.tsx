"use client";

import { createContext, useContext, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/types";
import { useToast } from "./toast";
import { buttonClass } from "./primitives";

type Action = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

const PendingCtx = createContext(false);

/** True while the surrounding <ActionForm> is waiting for its server action. */
export function useActionPending() {
  return useContext(PendingCtx);
}

/**
 * Form wrapper for server actions that return ActionResult.
 * Shows a toast with result.message, optionally navigates to result.redirectTo,
 * and calls onSuccess (e.g. to close a modal).
 *
 * The result is handled inside the submit transition (not in an effect), so it still
 * works when the server revalidation unmounts this form — e.g. a modal whose trigger
 * disappears after the action. Inputs are kept when the action fails.
 *
 *   <ActionForm action={sendProposal} className="grid gap-4">
 *     <input name="price" />
 *     <SubmitButton>Taklif yuborish</SubmitButton>
 *   </ActionForm>
 */
export function ActionForm({
  action,
  children,
  className,
  onSuccess,
  resetOnSuccess = false,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  onSuccess?: (r: ActionResult) => void;
  resetOnSuccess?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(form, submitter);
    startTransition(async () => {
      let r: ActionResult;
      try {
        r = await action(null, fd);
      } catch {
        r = { ok: false, message: "Xatolik yuz berdi. Qayta urinib ko‘ring." };
      }
      if (r.message) toast(r.message, r.ok ? "ok" : "error");
      if (!r.ok) return;
      if (resetOnSuccess) form.reset();
      onSuccess?.(r);
      // Data lives in the browser store, which re-renders subscribers by itself.
      if (r.redirectTo) router.push(r.redirectTo);
    });
  };

  return (
    <PendingCtx.Provider value={pending}>
      <form ref={ref} onSubmit={onSubmit} className={className} aria-busy={pending}>
        {children}
      </form>
    </PendingCtx.Provider>
  );
}

/** Submit button that shows a pending state while the server action runs. */
export function SubmitButton({
  children,
  pendingText = "Yuborilmoqda…",
  variant = "solid",
  size = "md",
  className,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "solid" | "ghost" | "accent" | "soft" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  name?: string;
  value?: string;
}) {
  const pending = useActionPending();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass(variant, size, className)}>
      {pending ? pendingText : children}
    </button>
  );
}
