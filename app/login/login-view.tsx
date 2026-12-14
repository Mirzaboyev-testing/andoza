"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { setSessionId, useSessionUser } from "@/lib/session";
import { safeNext } from "@/lib/actions/auth";
import { cn } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Art, IkatDefs } from "@/components/art/art";
import { Avatar, buttonClass } from "@/components/ui/primitives";
import { QuickLogin, SignInForm } from "@/components/auth/sign-in";
import { RegisterWizard } from "@/components/auth/register-wizard";

type Mode = "signin" | "register";

const gutter = {
  paddingLeft: "max(20px, env(safe-area-inset-left, 0px))",
  paddingRight: "max(20px, env(safe-area-inset-right, 0px))",
};

export function LoginView() {
  const db = useDB();
  const sp = useSearchParams();
  const router = useRouter();
  const me = useSessionUser();

  const roleParam: Role | null = sp.get("role") === "company" ? "company" : sp.get("role") === "designer" ? "designer" : null;
  const next = sp.get("next");
  // New visitors see the role choice first; returning users open ?mode=signin.
  // A signed-out deep link (/login?mode=signin&next=/briefs/view?id=…) opens sign-in too.
  const modeParam = sp.get("mode");
  const [mode, setMode] = useState<Mode>(modeParam === "signin" || (next && modeParam !== "register") ? "signin" : "register");

  // Direct demo link: /login/?as=c_bahor&next=/briefs/new skips the screen entirely.
  const as = sp.get("as");
  const direct = as && db.users.some((u) => u.id === as) ? as : null;
  useEffect(() => {
    if (!direct) return;
    setSessionId(direct);
    router.replace(safeNext(next));
  }, [direct, next, router]);

  const switchMode = (m: Mode) => {
    setMode(m);
    const q = new URLSearchParams(sp.toString());
    if (m === "signin") q.set("mode", "signin");
    else if (next) q.set("mode", "register");
    else q.delete("mode");
    const qs = q.toString();
    router.replace(`/login${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  if (direct) return <div className="min-h-screen bg-paper" aria-busy="true" />;

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <IkatDefs />

      {/* editorial side (desktop) */}
      <section className="pattern-paper relative hidden min-w-0 flex-col justify-between gap-10 border-r border-rule p-10 lg:flex">
        <Link href="/" className="display w-fit text-[28px] font-semibold">
          ANDOZA<span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-rose align-middle" />
        </Link>
        <div className="grid grid-cols-[1.4fr_1fr] grid-rows-[170px_170px] gap-2">
          <Art variant="ikatDress" src="atlas-ikat-coat" label="Atlas palto" sub="AW26" className="row-span-2 rounded-2xl" />
          <Art variant="pleat" src="terracotta-dress" label="Terrakota ko‘ylak" sub="SS27" className="rounded-2xl" />
          <Art variant="weave" src="suzani-hoodie" label="Suzani xudi" sub="Kashta" className="rounded-2xl" />
        </div>
        <div className="grid gap-5">
          <p className="display text-[44px] leading-[1.02]">
            Dizayndan <em className="font-normal">daromadgacha</em>
          </p>
          <ul className="grid gap-2 text-[14.5px] text-muted">
            <li>✓ Isbotlangan portfolio: eskizdan namunagacha</li>
            <li>✓ Bir jumlada buyurtma, AI qolganini to‘ldiradi</li>
            <li>✓ Pul platformada turadi, bosqichma-bosqich o‘tadi</li>
          </ul>
        </div>
      </section>

      {/* form side */}
      <section className="flex min-w-0 flex-col py-6 sm:py-10" style={gutter}>
        <div className="mx-auto flex w-full min-w-0 max-w-[460px] flex-1 flex-col">
          <div className="mb-8 flex items-center justify-between gap-3">
            <Link href="/" className="display text-[24px] font-semibold lg:invisible">
              ANDOZA<span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-rose align-middle" />
            </Link>
            <Link href="/" className="text-[13.5px] font-medium text-muted hover:text-ink">
              ← Bosh sahifa
            </Link>
          </div>

          <div className="my-auto grid gap-7">
            {me && (
              <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-rule bg-sheet p-3">
                <Avatar name={me.name} id={me.id} hue={me.hue} size={36} />
                <p className="min-w-0 flex-1 text-[13.5px]">
                  <span className="text-muted">Siz kirgansiz:</span> <b className="font-semibold">{me.name}</b>
                </p>
                <div className="flex gap-2">
                  <Link href={safeNext(next)} className={buttonClass("solid", "sm")}>
                    Kabinet
                  </Link>
                  <button type="button" onClick={() => setSessionId(null)} className={buttonClass("ghost", "sm")}>
                    Chiqish
                  </button>
                </div>
              </div>
            )}

            {/* sign in / sign up switch */}
            <div className="grid grid-cols-2 gap-1 rounded-full border border-rule bg-sheet p-1" role="tablist" aria-label="Kirish yoki ro‘yxatdan o‘tish">
              {(
                [
                  ["register", "Ro‘yxatdan o‘tish"],
                  ["signin", "Kirish"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={cn("h-10 rounded-full text-[14px] font-semibold transition", mode === m ? "bg-ink text-sheet shadow-soft" : "text-muted hover:text-ink")}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === "signin" ? (
              <div className="grid gap-7">
                <div>
                  <h1 className="display text-[36px] leading-tight">Xush kelibsiz</h1>
                  <p className="mt-1 text-[15px] text-muted">Hisobingizga kiring yoki demo hisobni bir bosishda oching.</p>
                </div>
                <SignInForm next={next} onRegister={() => switchMode("register")} />
                <div className="flex items-center gap-3 text-[12px] text-muted" aria-hidden>
                  <span className="h-px flex-1 bg-rule" />
                  yoki demo hisob bilan
                  <span className="h-px flex-1 bg-rule" />
                </div>
                <QuickLogin next={next} highlight={roleParam} />
              </div>
            ) : (
              <div className="grid gap-4">
                <h1 className="sr-only">Ro‘yxatdan o‘tish</h1>
                <RegisterWizard initialRole={roleParam} next={next} onSignIn={() => switchMode("signin")} />
              </div>
            )}
          </div>

        </div>
      </section>
    </div>
  );
}
