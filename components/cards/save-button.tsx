"use client";

import { useTransition } from "react";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { toggleSavedDesigner } from "@/lib/actions/saved";
import { useToast } from "@/components/ui/toast";
import { buttonClass } from "@/components/ui/primitives";

/** "☆ Saqlash" — a customer's shortlist toggle on a designer profile. */
export function SaveDesignerButton({ designerId }: { designerId: string }) {
  const me = useUser();
  const db = useDB();
  const toast = useToast();
  const [pending, start] = useTransition();
  const saved = (db.saved ?? []).some((s) => s.userId === me.id && s.designerId === designerId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await toggleSavedDesigner(designerId);
          toast(r.message, r.ok ? "ok" : "error");
        })
      }
      className={buttonClass(saved ? "soft" : "ghost", "md")}
    >
      {saved ? "★ Saqlangan" : "☆ Saqlash"}
    </button>
  );
}
