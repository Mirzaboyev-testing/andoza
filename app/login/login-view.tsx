"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setSessionId } from "@/lib/session";
import { GUIDE_PATH, REPO_URL, withBase } from "@/lib/env";
import { useDB } from "@/lib/db";
import { getCompany, getDesigner } from "@/lib/queries";
import { COMPANY_KIND_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { loginAs } from "@/lib/actions/auth";
import { cn } from "@/lib/format";
import type { Role } from "@/lib/types";
import { Art, IkatDefs } from "@/components/art/art";
import { Avatar, Chip } from "@/components/ui/primitives";
import { RegisterForm } from "./register-form";

const DESIGNER_PERSONAS = ["u_dilnoza", "u_madina", "u_zarina"];
const CUSTOMER_PERSONAS = ["c_bahor", "c_oydin", "c_shahlo"];

const ROLES: { role: Role; title: string; line: string }[] = [
  { role: "designer", title: "Men dizaynerman", line: "Portfolio, buyurtmalar, do‘kon, karyera" },
  { role: "company", title: "Menga dizayner kerak", line: "Brief yozaman, dizayner tanlayman, to‘layman" },
];

export function LoginView() {
  const db = useDB();
  const sp = useSearchParams();
  const router = useRouter();
  const wanted = sp.get("role");
  // Direct demo link: /login/?as=c_bahor&next=/briefs/new skips the picker.
  const as = sp.get("as");
  const next = sp.get("next");
  const direct = as && db.users.some((u) => u.id === as) ? as : null;
  useEffect(() => {
    if (!direct) return;
    setSessionId(direct);
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
    router.replace(safeNext);
  }, [direct, next, router]);
  const [role, setRole] = useState<Role>(wanted === "company" ? "company" : "designer");
  const designers = DESIGNER_PERSONAS.map((id) => getDesigner(id, db)).filter((d) => d !== undefined);
  const customers = CUSTOMER_PERSONAS.map((id) => getCompany(id, db)).filter((c) => c !== undefined);

  if (direct) return <div className="min-h-screen bg-paper" aria-busy="true" />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <IkatDefs />
      {/* editorial side */}
      <section className="pattern-paper relative hidden flex-col justify-between border-r border-rule p-10 lg:flex">
        <Link href="/" className="display text-[28px] font-semibold">
          ANDOZA<span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-rose align-middle" />
        </Link>
        <div className="grid grid-cols-[1.4fr_1fr] grid-rows-[170px_170px] gap-2">
          <Art variant="studio" label="Indigo trench" sub="AW26" className="row-span-2 rounded-2xl" />
          <Art variant="ikatDress" label="Atlas ko‘ylak" sub="SS27" className="rounded-2xl" />
          <Art variant="pleat" label="Plisse" sub="Mato" className="rounded-2xl" />
        </div>
        <div>
          <p className="display text-[44px] leading-[1.02]">
            Dizayndan <em className="font-normal">daromadgacha</em>
          </p>
          <p className="mt-3 max-w-md text-[15px] text-muted">
            Dizayner jarayonini isbot bilan ko‘rsatadi. Buyurtmachi bir jumlada brief yozadi va xavfsiz to‘laydi.
          </p>
        </div>
      </section>

      {/* picker side */}
      <section
        className="flex flex-col justify-center py-10"
        style={{ paddingLeft: "max(20px, env(safe-area-inset-left, 0px))", paddingRight: "max(20px, env(safe-area-inset-right, 0px))" }}
      >
        <div className="mx-auto w-full max-w-xl">
          <Link href="/" className="display mb-8 block text-[26px] font-semibold lg:hidden">
            ANDOZA
          </Link>
          <p className="label text-accent!">Demo’ga kirish · parolsiz</p>
          <h1 className="display mt-2 text-[40px] leading-tight">Siz kimsiz?</h1>
          <p className="mt-2 text-[15px] text-muted">Platformada ikki rol bor. Rolni tanlang, keyin tayyor personani bosing yoki o‘z hisobingizni oching.</p>

          <div className="mt-7 grid grid-cols-2 gap-2" role="tablist" aria-label="Rol">
            {ROLES.map((r) => (
              <button
                key={r.role}
                type="button"
                role="tab"
                aria-selected={role === r.role}
                onClick={() => setRole(r.role)}
                className={cn(
                  "grid gap-1 rounded-2xl border p-4 text-left transition",
                  role === r.role ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink/40",
                )}
              >
                <span className="display text-[20px] leading-tight sm:text-[22px]">{r.title}</span>
                <span className={cn("text-[12.5px]", role === r.role ? "opacity-75" : "text-muted")}>{r.line}</span>
              </button>
            ))}
          </div>

          <p className="label mt-7 mb-3">{role === "designer" ? "Dizayner personalari" : "Buyurtmachi personalari"}</p>
          <div className="grid gap-2.5">
            {role === "designer"
              ? designers.map((d) => (
                  <form key={d.user.id} action={loginAs}>
                    <input type="hidden" name="userId" value={d.user.id} />
                    <button className="lift flex w-full items-center gap-4 rounded-2xl border border-rule bg-sheet p-3.5 text-left">
                      <Avatar name={d.user.name} hue={d.user.hue} size={46} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{d.user.name}</span>
                        <span className="block truncate text-[13px] text-muted">
                          {d.profile.title} · {d.user.city}
                        </span>
                      </span>
                      <Chip tone={d.profile.level === "middle" ? "accent" : "outline"}>{LEVEL_LABEL[d.profile.level]}</Chip>
                    </button>
                  </form>
                ))
              : customers.map((c) => (
                  <form key={c.user.id} action={loginAs}>
                    <input type="hidden" name="userId" value={c.user.id} />
                    <button className="lift flex w-full items-center gap-4 rounded-2xl border border-rule bg-sheet p-3.5 text-left">
                      <Avatar name={c.user.name} hue={c.user.hue} size={46} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{c.user.name}</span>
                        <span className="block truncate text-[13px] text-muted">{c.user.bio ?? c.profile.about}</span>
                      </span>
                      <Chip tone={c.profile.kind === "shaxsiy" ? "rose" : "outline"}>{COMPANY_KIND_LABEL[c.profile.kind]}</Chip>
                    </button>
                  </form>
                ))}
          </div>

          <div className="seam my-8" />
          <RegisterForm key={role} initialRole={role} />
          <p className="mt-6 text-[12.5px] text-muted">
            Demo ma’lumotlari faqat shu brauzerda saqlanadi. Boshqa qurilmada demo boshidan boshlanadi.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-semibold">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              GitHub’da kod ↗
            </a>
            <a href={withBase(GUIDE_PATH)} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              Qo‘llanma ↗
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}
