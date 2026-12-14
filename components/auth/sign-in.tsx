"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDB } from "@/lib/db";
import { setSessionId } from "@/lib/session";
import { getCompany, getDesigner } from "@/lib/queries";
import { COMPANY_KIND_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { DEMO_PASSWORD } from "@/lib/auth";
import { safeNext, signIn } from "@/lib/actions/auth";
import { useToast } from "@/components/ui/toast";
import { Avatar, buttonClass } from "@/components/ui/primitives";
import { PasswordField, TextField } from "./fields";

const DESIGNER_PERSONAS = ["u_dilnoza", "u_madina", "u_zarina"];
const CUSTOMER_PERSONAS = ["c_bahor", "c_oydin", "c_shahlo"];

/** Email + password form. */
export function SignInForm({ next, onRegister }: { next: string | null; onRegister: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<{ field?: "email" | "password"; message: string } | null>(null);
  const [pending, start] = useTransition();
  const emailRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await signIn(email, password, next);
      if (!r.ok) {
        setError({ field: r.field, message: r.message ?? "Kirib bo‘lmadi" });
        (r.field === "password" ? passRef : emailRef).current?.focus();
        return;
      }
      setError(null);
      toast(r.message ?? "Xush kelibsiz", "ok");
      router.replace(r.redirectTo ?? "/dashboard");
    });
  };

  const fillDemo = () => {
    setEmail("dilnoza@demo.andoza");
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" aria-busy={pending}>
      <TextField
        ref={emailRef}
        id="signin-email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="siz@misol.uz"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error?.field === "email") setError(null);
        }}
        error={error?.field === "email" ? error.message : undefined}
      />
      <PasswordField
        ref={passRef}
        id="signin-password"
        label="Parol"
        autoComplete="current-password"
        placeholder="Parolingiz"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (error?.field === "password") setError(null);
        }}
        error={error?.field === "password" ? error.message : undefined}
      />
      {error && !error.field && (
        <p role="alert" className="text-[13px] font-medium text-rose">
          {error.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("solid", "lg", "w-full")}>
        {pending ? "Tekshirilmoqda…" : "Kirish"}
      </button>
      <p className="text-center text-[13.5px] text-muted">
        Hisobingiz yo‘qmi?{" "}
        <button type="button" onClick={onRegister} className="font-semibold text-accent hover:underline">
          Ro‘yxatdan o‘ting
        </button>
      </p>
      <p className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-[12.5px] text-accent">
        Demo hisob: <b className="font-mono">dilnoza@demo.andoza</b> · parol <b className="font-mono">{DEMO_PASSWORD}</b>{" "}
        <button type="button" onClick={fillDemo} className="ml-1 font-semibold underline underline-offset-2">
          To‘ldirish
        </button>
      </p>
    </form>
  );
}

/** One-tap demo personas, grouped by role. */
export function QuickLogin({ next, highlight }: { next: string | null; highlight?: "designer" | "company" | null }) {
  const db = useDB();
  const router = useRouter();
  const toast = useToast();
  const designers = DESIGNER_PERSONAS.map((id) => getDesigner(id, db)).filter((d) => d !== undefined);
  const customers = CUSTOMER_PERSONAS.map((id) => getCompany(id, db)).filter((c) => c !== undefined);

  const enter = (id: string, name: string) => {
    setSessionId(id);
    toast(`${name.replace(" (demo)", "")} sifatida kirdingiz`, "ok");
    router.replace(safeNext(next));
  };

  const groups = [
    {
      key: "designer" as const,
      title: "Dizayner sifatida",
      rows: designers.map((d) => ({ id: d.user.id, name: d.user.name, hue: d.user.hue, sub: `${d.profile.title} · ${LEVEL_LABEL[d.profile.level]}` })),
    },
    {
      key: "company" as const,
      title: "Buyurtmachi sifatida",
      rows: customers.map((c) => ({ id: c.user.id, name: c.user.name, hue: c.user.hue, sub: COMPANY_KIND_LABEL[c.profile.kind] })),
    },
  ];
  const ordered = highlight === "company" ? [groups[1]!, groups[0]!] : groups;

  return (
    <div className="grid gap-5">
      {ordered.map((g) => (
        <div key={g.key} className="grid gap-2">
          <p className="label">{g.title}</p>
          <ul className="grid gap-1.5">
            {g.rows.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => enter(r.id, r.name)}
                  className="group flex w-full min-w-0 items-center gap-3 rounded-2xl border border-rule bg-sheet px-3 py-2.5 text-left transition hover:border-ink/40 hover:shadow-soft"
                >
                  <Avatar name={r.name} id={r.id} hue={r.hue} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{r.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">{r.sub}</span>
                  </span>
                  <span className="flex-none text-[13px] font-semibold text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden>
                    Kirish →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
