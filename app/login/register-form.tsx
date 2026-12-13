"use client";

import { useState } from "react";
import { register } from "@/lib/actions/auth";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Field, inputClass } from "@/components/ui/primitives";
import { COMPANY_KIND_LABEL, SPECIALTY_LABEL } from "@/lib/labels";
import { cn } from "@/lib/format";

export function RegisterForm({ initialRole = "designer" }: { initialRole?: "designer" | "company" }) {
  const [role, setRole] = useState<"designer" | "company">(initialRole);
  return (
    <details className="group rounded-2xl border border-rule bg-sheet">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-semibold">
        Yangi hisob ochish
        <span className="text-muted transition group-open:rotate-45">+</span>
      </summary>
      <ActionForm action={register} className="grid gap-4 border-t border-rule p-4">
        <input type="hidden" name="role" value={role} />
        <div className="grid grid-cols-2 gap-1 rounded-full bg-paper p-1" role="radiogroup" aria-label="Rol">
          {(["designer", "company"] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={cn("rounded-full py-2 text-[13.5px] font-semibold transition", role === r ? "bg-ink text-sheet" : "text-muted")}
            >
              {r === "designer" ? "Dizayner" : "Buyurtmachi"}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={role === "designer" ? "Ism familiya" : "Ism yoki kompaniya nomi"}>
            <input id="reg-name" name="name" required minLength={3} className={inputClass} placeholder={role === "designer" ? "Masalan, Shahnoza Olimova" : "Masalan, Gulnor Moda"} />
          </Field>
          <Field label="Shahar">
            <input id="reg-city" name="city" className={inputClass} defaultValue="Toshkent" />
          </Field>
        </div>
        {role === "designer" ? (
          <Field label="Mutaxassislik">
            <select id="reg-specialty" name="specialty" className={inputClass} defaultValue="fashion">
              {Object.entries(SPECIALTY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Turi">
            <select id="reg-kind" name="kind" className={inputClass} defaultValue="shaxsiy">
              {Object.entries(COMPANY_KIND_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        )}
        <SubmitButton size="lg" pendingText="Hisob yaratilmoqda…">
          Hisob ochish
        </SubmitButton>
      </ActionForm>
    </details>
  );
}
