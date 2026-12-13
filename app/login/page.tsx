import type { Metadata } from "next";
import Link from "next/link";
import { readDB } from "@/lib/db";
import { getCompany, getDesigner } from "@/lib/queries";
import { COMPANY_KIND_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { loginAs } from "@/lib/actions/auth";
import { Art, IkatDefs } from "@/components/art/art";
import { Avatar, Chip } from "@/components/ui/primitives";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Kirish" };
export const dynamic = "force-dynamic";

const DESIGNER_PERSONAS = ["u_dilnoza", "u_madina", "u_zarina"];
const COMPANY_PERSONAS = ["c_bahor", "c_oydin"];

export default function LoginPage() {
  const db = readDB();
  const designers = DESIGNER_PERSONAS.map((id) => getDesigner(id, db)).filter((d) => d !== undefined);
  const companies = COMPANY_PERSONAS.map((id) => getCompany(id, db)).filter((c) => c !== undefined);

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
            Jarayoningizni isbot bilan ko‘rsating, buyurtmani xavfsiz bajaring, andozangizni soting.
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
          <p className="label text-accent!">Demo’ga kirish</p>
          <h1 className="display mt-2 text-[40px] leading-tight">Kim sifatida kirasiz?</h1>
          <p className="mt-2 text-[15px] text-muted">Parol kerak emas. Personani tanlang yoki yangi hisob oching.</p>

          <p className="label mt-8 mb-3">Dizayner</p>
          <div className="grid gap-2.5">
            {designers.map((d) => (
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
            ))}
          </div>

          <p className="label mt-7 mb-3">Buyurtmachi</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {companies.map((c) => (
              <form key={c.user.id} action={loginAs}>
                <input type="hidden" name="userId" value={c.user.id} />
                <button className="lift flex w-full items-center gap-3 rounded-2xl border border-rule bg-sheet p-3.5 text-left">
                  <Avatar name={c.user.name} hue={c.user.hue} size={42} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{c.user.name}</span>
                    <span className="block text-[13px] text-muted">{COMPANY_KIND_LABEL[c.profile.kind]}</span>
                  </span>
                </button>
              </form>
            ))}
          </div>

          <div className="seam my-8" />
          <RegisterForm />
        </div>
      </section>
    </div>
  );
}
