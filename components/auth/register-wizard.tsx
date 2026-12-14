"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SIGNUP_LEVELS, signUp, validateAccount, type SignUpInput } from "@/lib/actions/auth";
import { COMPANY_KIND_LABEL, LEVEL_LABEL, SKILL_GROUPS, SKILL_LABEL, SPECIALTY_LABEL, STYLE_LABEL } from "@/lib/labels";
import { REDUCED_FEE_PCT, STANDARD_FEE_PCT } from "@/lib/rules";
import { cn } from "@/lib/format";
import type { CompanyKind, Level, Role, Skill, Specialty, Style } from "@/lib/types";
import { useToast } from "@/components/ui/toast";
import { Art } from "@/components/art/art";
import { buttonClass } from "@/components/ui/primitives";
import { FieldError, PasswordField, TextField, ToggleChip, authInput } from "./fields";

// Three-step sign-up: 1 · role → 2 · account → 3 · profile.

const CITIES = ["Toshkent", "Samarqand", "Buxoro", "Namangan", "Andijon", "Farg‘ona", "Qo‘qon", "Nukus", "Qarshi", "Termiz", "Xiva", "Navoiy", "Jizzax", "Guliston"];

const KIND_INFO: Record<CompanyKind, string> = {
  fabrika: "Kolleksiya, tech pack, grading",
  brend: "Kapsula, print, lookbook",
  dokon: "Mahsulot va kontent",
  shaxsiy: "To‘y libosi, milliy libos, bitta buyum",
  teatr: "Sahna va kino kostyumlari",
};

const NEED_PLACEHOLDER: Record<CompanyKind, string> = {
  fabrika: "Masalan: yozgi ayollar ko‘ylagi, paxtadan, 500 dona, may oxirigacha",
  brend: "Masalan: Navro‘zga atlas naqshli 6 obrazli kapsula",
  dokon: "Masalan: bahorgi lookbook uchun stilist kerak",
  shaxsiy: "Masalan: aprel oyidagi to‘yimga atlas va zardo‘zi elementli libos",
  teatr: "Masalan: spektakl uchun 12 ta tarixiy kostyum",
};

const LEVEL_INFO: Partial<Record<Level, string>> = {
  talaba: `O‘qiyapman · komissiya ${REDUCED_FEE_PCT}%`,
  junior: `2 yilgacha tajriba · komissiya ${REDUCED_FEE_PCT}%`,
  middle: `2–5 yil tajriba · komissiya ${STANDARD_FEE_PCT}%`,
  senior: `5 yildan ortiq · komissiya ${STANDARD_FEE_PCT}%`,
};

const SPECIALTIES = Object.keys(SPECIALTY_LABEL) as Specialty[];
const STYLES = Object.keys(STYLE_LABEL) as Style[];
const KINDS = Object.keys(COMPANY_KIND_LABEL) as CompanyKind[];

const STEPS = ["Rol", "Hisob", "Profil"];

function toggle<T>(list: T[], v: T, max: number): T[] {
  if (list.includes(v)) return list.filter((x) => x !== v);
  return list.length >= max ? list : [...list, v];
}

export function RegisterWizard({ initialRole, next, onSignIn }: { initialRole: Role | null; next?: string | null; onSignIn: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(initialRole ? 1 : 0);
  const [role, setRole] = useState<Role>(initialRole ?? "designer");
  const [roleChosen, setRoleChosen] = useState(Boolean(initialRole));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Toshkent");
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [styles, setStyles] = useState<Style[]>([]);
  const [available, setAvailable] = useState(true);
  const [level, setLevel] = useState<Level>("talaba");
  const [kind, setKind] = useState<CompanyKind>("shaxsiy");
  const [need, setNeed] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const stepRef = useRef<HTMLDivElement>(null);
  // Typing in a field clears that field's error.
  const clearErr = (key: string) =>
    setErrors((e) => {
      if (!e[key]) return e;
      const rest = { ...e };
      delete rest[key];
      return rest;
    });

  // Move focus to the new step's heading so keyboard and screen-reader users follow along.
  useEffect(() => {
    stepRef.current?.querySelector<HTMLElement>("[data-step-title]")?.focus();
  }, [step]);

  const chooseRole = (r: Role) => {
    setRole(r);
    setRoleChosen(true);
    setErrors({});
    setStep(1);
  };

  const nextFromAccount = () => {
    const e = validateAccount({ role, name, email, password });
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(2);
    else document.getElementById(`reg-${Object.keys(e)[0]}`)?.focus();
  };

  const finish = () => {
    if (role === "designer" && specialties.length === 0) {
      setErrors({ specialties: "Kamida bitta mutaxassislikni tanlang" });
      return;
    }
    const input: SignUpInput = { role, name, email, password, city, specialties, skills, styles, available, level, kind, need, next };
    start(async () => {
      const r = await signUp(input);
      if (!r.ok) {
        toast(r.message ?? "Hisob ochilmadi", "error");
        setStep(1);
        setErrors(validateAccount({ role, name, email, password }));
        return;
      }
      toast(r.message ?? "Hisob ochildi", "ok");
      router.replace(r.redirectTo ?? "/dashboard");
    });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) nextFromAccount();
    else if (step === 2) finish();
  };

  return (
    <div ref={stepRef} className="grid gap-6">
      {/* progress */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Ro‘yxatdan o‘tish bosqichlari">
        {STEPS.map((s, i) => (
          <li key={s} className="grid gap-1.5" aria-current={i === step ? "step" : undefined}>
            <span className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-ink" : "bg-rule")} />
            <span className={cn("font-mono text-[11px] uppercase tracking-[0.08em]", i === step ? "text-ink" : "text-muted")}>
              {i + 1} · {s}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="grid gap-4">
          <div>
            <h2 data-step-title tabIndex={-1} className="display text-[34px] leading-[1.05] outline-none">
              Siz kimsiz?
            </h2>
            <p className="mt-2 text-[15px] text-muted">
              ANDOZA dizaynerlarni ularga muhtoj fabrika, brend va oddiy odamlar bilan bog‘laydi. Rolingizni tanlang, hisob 1 daqiqada ochiladi.
            </p>
          </div>
          <div className="grid gap-3" role="radiogroup" aria-label="Rol">
            {(
              [
                { r: "designer", title: "Men dizaynerman", lines: ["Isbotlangan portfolio", "Mos buyurtmalar va xavfsiz to‘lov", "Andoza va print sotish"], art: "studio" },
                { r: "company", title: "Menga dizayner kerak", lines: ["Fabrika, brend, do‘kon yoki shaxsiy mijoz", "Bir jumlada buyurtma, AI to‘ldiradi", "Pul bosqichma-bosqich o‘tadi"], art: "ikatDress" },
              ] as const
            ).map((o) => (
              <button
                key={o.r}
                type="button"
                role="radio"
                aria-checked={role === o.r}
                onClick={() => chooseRole(o.r)}
                className={cn(
                  "group grid min-w-0 grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-sheet p-3 text-left transition",
                  role === o.r && roleChosen ? "border-ink" : "border-rule hover:border-ink/50 hover:shadow-soft",
                )}
              >
                <Art variant={o.art} className="h-[72px] w-[72px] rounded-xl" />
                <span className="min-w-0">
                  <span className="display block text-[21px] leading-tight">{o.title}</span>
                  <span className="mt-1 grid gap-0.5 text-[12.5px] text-muted">
                    {o.lines.map((l) => (
                      <span key={l} className="truncate">
                        · {l}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="text-[18px] text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden>
                  →
                </span>
              </button>
            ))}
          </div>
          <p className="text-center text-[13.5px] text-muted">
            Hisobingiz bormi?{" "}
            <button type="button" onClick={onSignIn} className="font-semibold text-accent hover:underline">
              Kirish
            </button>
          </p>
        </div>
      )}

      {step > 0 && (
        <form onSubmit={onSubmit} noValidate className="grid gap-5" aria-busy={pending}>
          {step === 1 && (
            <>
              <div>
                <h2 data-step-title tabIndex={-1} className="display text-[30px] leading-tight outline-none">
                  Hisob ma’lumotlari
                </h2>
                <p className="mt-1 text-[14.5px] text-muted">
                  {role === "designer" ? "Dizayner hisobi" : "Buyurtmachi hisobi"} ·{" "}
                  <button type="button" onClick={() => setStep(0)} className="font-semibold text-accent hover:underline">
                    rolni o‘zgartirish
                  </button>
                </p>
              </div>
              <TextField
                id="reg-name"
                label={role === "designer" ? "Ism familiya" : "Ism yoki kompaniya nomi"}
                autoComplete={role === "designer" ? "name" : "organization"}
                placeholder={role === "designer" ? "Masalan, Nilufar Qosimova" : "Masalan, Gulnor Moda yoki ismingiz"}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearErr("name");
                }}
                error={errors.name}
              />
              <TextField
                id="reg-email"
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
                  clearErr("email");
                }}
                error={errors.email}
              />
              <PasswordField
                id="reg-password"
                label="Parol"
                autoComplete="new-password"
                placeholder="Kamida 6 belgi"
                meter
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearErr("password");
                }}
                error={errors.password}
              />
              <div className="grid gap-1.5">
                <label htmlFor="reg-city" className="text-[13.5px] font-semibold">
                  Shahar
                </label>
                <input id="reg-city" list="reg-cities" autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} className={cn(authInput, "border-rule")} />
                <datalist id="reg-cities">
                  {CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </>
          )}

          {step === 2 && role === "designer" && (
            <>
              <div>
                <h2 data-step-title tabIndex={-1} className="display text-[30px] leading-tight outline-none">
                  Profilingiz
                </h2>
                <p className="mt-1 text-[14.5px] text-muted">Bu ma’lumotlar bo‘yicha sizga mos buyurtmalar tanlanadi.</p>
              </div>
              <fieldset className="grid gap-2.5">
                <legend className="mb-2 text-[13.5px] font-semibold">
                  Mutaxassislik <span className="font-normal text-muted">· 2 tagacha</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {SPECIALTIES.map((s) => (
                    <ToggleChip key={s} on={specialties.includes(s)} disabled={specialties.length >= 2} onClick={() => { setSpecialties((l) => toggle(l, s, 2)); setErrors({}); }}>
                      {SPECIALTY_LABEL[s]}
                    </ToggleChip>
                  ))}
                </div>
                <FieldError id="reg-spec-err">{errors.specialties}</FieldError>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-[13.5px] font-semibold">Darajangiz</legend>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Daraja">
                  {SIGNUP_LEVELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={level === l}
                      onClick={() => setLevel(l)}
                      className={cn(
                        "grid min-w-0 gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition",
                        level === l ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink/40",
                      )}
                    >
                      <span className="text-[14px] font-semibold">{LEVEL_LABEL[l]}</span>
                      <span className={cn("text-[12px] leading-snug", level === l ? "opacity-75" : "text-muted")}>{LEVEL_INFO[l]}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[12.5px] text-muted">Komissiya shu darajaga qarab hisoblanadi.</p>
              </fieldset>
              {SKILL_GROUPS.map((g) => (
                <fieldset key={g.title} className="grid gap-2.5">
                  <legend className="mb-2 text-[13.5px] font-semibold">
                    {g.title} <span className="font-normal text-muted">· ixtiyoriy</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {g.skills.map((s) => (
                      <ToggleChip key={s} on={skills.includes(s)} onClick={() => setSkills((l) => toggle(l, s, 10))}>
                        {SKILL_LABEL[s]}
                      </ToggleChip>
                    ))}
                  </div>
                </fieldset>
              ))}
              <p className="-mt-2 text-[12.5px] text-muted">✓ belgi (tasdiq) faqat qabul qilingan ish yoki mahorat sinovidan keyin beriladi.</p>
              <fieldset className="grid gap-2.5">
                <legend className="mb-2 text-[13.5px] font-semibold">
                  Uslubingiz <span className="font-normal text-muted">· 3 tagacha</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {STYLES.map((s) => (
                    <ToggleChip key={s} on={styles.includes(s)} disabled={styles.length >= 3} onClick={() => setStyles((l) => toggle(l, s, 3))}>
                      {STYLE_LABEL[s]}
                    </ToggleChip>
                  ))}
                </div>
              </fieldset>
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-rule bg-sheet px-4 py-3">
                <span>
                  <span className="block text-[14.5px] font-semibold">Buyurtma olishga tayyorman</span>
                  <span className="block text-[12.5px] text-muted">Profilingizda «● Buyurtma oladi» ko‘rinadi</span>
                </span>
                <input id="reg-available" type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
              </label>
            </>
          )}

          {step === 2 && role === "company" && (
            <>
              <div>
                <h2 data-step-title tabIndex={-1} className="display text-[30px] leading-tight outline-none">
                  Siz haqingizda
                </h2>
                <p className="mt-1 text-[14.5px] text-muted">Shunga qarab dizaynerlar va buyurtma shablonlari tavsiya qilinadi.</p>
              </div>
              <fieldset className="grid gap-2">
                <legend className="mb-2 text-[13.5px] font-semibold">Siz kimsiz?</legend>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                  {KINDS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={kind === k}
                      onClick={() => setKind(k)}
                      className={cn(
                        "grid min-w-0 gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition",
                        kind === k ? "border-ink bg-ink text-sheet" : "border-rule bg-sheet hover:border-ink/40",
                      )}
                    >
                      <span className="text-[14px] font-semibold">{COMPANY_KIND_LABEL[k]}</span>
                      <span className={cn("truncate text-[12px]", kind === k ? "opacity-75" : "text-muted")}>{KIND_INFO[k]}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-1.5">
                <label htmlFor="reg-need" className="text-[13.5px] font-semibold">
                  Nima kerak? <span className="font-normal text-muted">· ixtiyoriy</span>
                </label>
                <textarea
                  id="reg-need"
                  rows={3}
                  value={need}
                  onChange={(e) => setNeed(e.target.value)}
                  placeholder={NEED_PLACEHOLDER[kind]}
                  className={cn(authInput, "h-auto resize-none border-rule py-3 leading-relaxed")}
                />
                <p className="text-[12.5px] text-muted">Yozsangiz, keyingi sahifada AI uni to‘liq buyurtmaga aylantiradi.</p>
              </div>
            </>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <button type="button" onClick={() => setStep((s) => s - 1)} className={buttonClass("ghost", "lg")}>
              ← Orqaga
            </button>
            <button type="submit" disabled={pending} className={buttonClass("solid", "lg", "min-w-[150px] flex-1 sm:flex-none")}>
              {step === 1 ? "Davom etish →" : pending ? "Hisob ochilmoqda…" : "Hisob ochish"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
