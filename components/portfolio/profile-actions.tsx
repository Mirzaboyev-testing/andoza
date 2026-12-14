"use client";

import Link from "next/link";
import type { ArtVariant, DB, DesignerProfile, ServicePackage, Skill } from "@/lib/types";
import { SKILL_LABEL } from "@/lib/labels";
import { cn, dayMonth, somRange } from "@/lib/format";
import { matchScore } from "@/lib/match";
import { openBriefs } from "@/lib/queries";
import { inviteToBrief } from "@/lib/actions/portfolio";
import { saveProfile } from "@/lib/actions/profile";
import { Art } from "@/components/art/art";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Button, Field, Ring, buttonClass, inputClass } from "@/components/ui/primitives";
import { PACKAGE_TIERS, TIER_LABEL } from "./options";

/* ---------------- Briefga taklif qilish (company → invite to an open brief) ---------------- */

export type InviteBrief = { id: string; title: string; cover: ArtVariant; budget: string; deadline: string; score: number };

/** A customer's open briefs for the invite modal, best match with this designer first. */
export function inviteBriefsFor(companyId: string, profile: DesignerProfile, db: DB): InviteBrief[] {
  return openBriefs(db)
    .filter((b) => b.companyId === companyId)
    .map((b) => ({
      id: b.id,
      title: b.title,
      cover: b.cover,
      budget: somRange(b.budgetFrom, b.budgetTo),
      deadline: dayMonth(b.deadline),
      score: matchScore(b, profile, db).score,
    }))
    .sort((a, b) => b.score - a.score);
}

function InviteForm({ designerId, designerName, briefs }: { designerId: string; designerName: string; briefs: InviteBrief[] }) {
  const close = useCloseModal();
  if (!briefs.length) {
    return (
      <div className="pattern-paper rounded-2xl border border-dashed border-rule px-5 py-8 text-center">
        <p className="display text-[20px]">Ochiq buyurtma yo‘q</p>
        <p className="mx-auto mt-1.5 max-w-xs text-[13.5px] text-muted">Avval bir jumlada buyurtma yozing — AI uni to‘liq texnik topshiriqqa aylantiradi.</p>
        <Link href="/briefs/new" className={buttonClass("solid", "md", "mt-5")}>
          ✦ Yangi buyurtma
        </Link>
      </div>
    );
  }
  return (
    <ActionForm action={inviteToBrief} onSuccess={close} className="grid gap-5">
      <input type="hidden" name="designerId" value={designerId} />
      <fieldset className="grid gap-2">
        <legend className="label mb-2">Qaysi buyurtma uchun?</legend>
        {briefs.map((b, i) => (
          <label
            key={b.id}
            htmlFor={`invite-${b.id}`}
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-rule bg-paper p-2.5 pr-3.5 transition hover:border-ink/30 has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
          >
            <input id={`invite-${b.id}`} type="radio" name="briefId" value={b.id} defaultChecked={i === 0} className="sr-only" />
            <Art variant={b.cover} seed={b.id} className="h-14 w-14 flex-none rounded-xl" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14.5px] font-semibold">{b.title}</span>
              <span className="mt-0.5 block truncate font-mono text-[11.5px] text-muted">
                {b.budget} · {b.deadline} gacha
              </span>
            </span>
            <Ring value={b.score} size="sm" />
          </label>
        ))}
      </fieldset>
      <Field label="Qisqa xabar (ixtiyoriy)">
        <textarea
          id="invite-message"
          name="message"
          rows={2}
          maxLength={120}
          placeholder={`${designerName.split(" ")[0]}, portfolioingiz bizga juda mos keldi`}
          className={cn(inputClass, "resize-none")}
        />
      </Field>
      <p className="text-[12.5px] text-muted">
        Dizaynerga bildirishnoma boradi. U buyurtmani ochib, narx va muddat bilan ariza yuboradi — pul faqat siz tanlaganingizda escrow’ga tushadi.
      </p>
      <SubmitButton size="lg" pendingText="Yuborilmoqda…">
        Taklif yuborish
      </SubmitButton>
    </ActionForm>
  );
}

export function InviteButton({
  designerId,
  designerName,
  briefs,
  label = "Buyurtmaga taklif qilish",
  variant = "solid",
  size = "md",
  className,
}: {
  designerId: string;
  designerName: string;
  briefs: InviteBrief[];
  /** trigger text and look; the modal stays the same */
  label?: string;
  variant?: "solid" | "ghost" | "soft";
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <Modal
      title="Buyurtmaga taklif qilish"
      description={`${designerName}ni ochiq buyurtmangizga taklif qiling`}
      trigger={(open) => (
        <Button variant={variant} size={size} onClick={open} className={className}>
          {label}
        </Button>
      )}
    >
      <InviteForm designerId={designerId} designerName={designerName} briefs={briefs} />
    </Modal>
  );
}

/* ---------------- Xabar yozish (demo) ---------------- */

export function MessageButton({ name }: { name: string }) {
  const toast = useToast();
  return (
    <Button
      variant="ghost"
      onClick={() => toast(`Demo: ${name.split(" ")[0]} bilan suhbat shartnoma ochilganda boshlanadi`)}
    >
      Xabar yozish
    </Button>
  );
}

/* ---------------- Profilni tahrirlash (owner) ---------------- */

export type EditableProfile = {
  title: string;
  bio: string;
  city: string;
  rateFrom: number;
  rateTo: number;
  available: boolean;
  skills: Skill[];
  verifiedSkills: Skill[];
  /** spoken languages, e.g. ["O‘zbek", "Rus"] */
  languages: string[];
  /** current packages, or starter ones when the designer has none yet */
  packages: ServicePackage[];
};

const CITIES = ["Toshkent", "Samarqand", "Buxoro", "Namangan", "Andijon", "Farg‘ona", "Qo‘qon", "Xiva", "Nukus", "Qarshi"];
const toMln = (n: number) => String(Math.round(n / 100_000) / 10).replace(".", ",");

function EditForm({ p }: { p: EditableProfile }) {
  const close = useCloseModal();
  return (
    <ActionForm action={saveProfile} onSuccess={close} className="grid gap-4">
      <Field label="Mutaxassislik">
        <input id="profile-title" name="title" defaultValue={p.title} required maxLength={80} className={inputClass} />
      </Field>
      <Field label="O‘zingiz haqingizda" hint="2–3 jumla: nima qilasiz va kim uchun">
        <textarea id="profile-bio" name="bio" defaultValue={p.bio} rows={3} maxLength={400} className={cn(inputClass, "resize-none")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr_1fr]">
        <Field label="Shahar">
          <input id="profile-city" name="city" defaultValue={p.city} list="profile-cities" required maxLength={40} className={inputClass} />
          <datalist id="profile-cities">
            {CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Narx, mln dan">
          <input id="profile-rate-from" name="rateFrom" defaultValue={toMln(p.rateFrom)} inputMode="decimal" required className={cn(inputClass, "font-mono")} />
        </Field>
        <Field label="mln gacha">
          <input id="profile-rate-to" name="rateTo" defaultValue={toMln(p.rateTo)} inputMode="decimal" required className={cn(inputClass, "font-mono")} />
        </Field>
      </div>
      <Field label="Tillar (vergul bilan)" hint="Ko‘pi bilan 6 ta, masalan: O‘zbek, Rus, Ingliz (B2)">
        <input
          id="profile-languages"
          name="languages"
          defaultValue={p.languages.join(", ")}
          maxLength={200}
          placeholder="O‘zbek, Rus, Ingliz"
          className={inputClass}
        />
      </Field>

      <label
        htmlFor="profile-available"
        className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-rule bg-paper px-4 py-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
      >
        <span>
          <span className="block text-[14.5px] font-semibold">Buyurtma olaman</span>
          <span className="block text-[12.5px] text-muted">O‘chirilsa, profilda «Band» deb ko‘rinadi</span>
        </span>
        <input id="profile-available" name="available" type="checkbox" defaultChecked={p.available} className="peer sr-only" />
        <span
          aria-hidden
          className="relative h-7 w-12 flex-none rounded-full bg-rule transition peer-checked:bg-ok after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-ink/75 after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-sheet"
        />
      </label>

      <fieldset>
        <legend className="label mb-2">Ko‘nikmalar</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SKILL_LABEL) as Skill[]).map((s) => {
            const verified = p.verifiedSkills.includes(s);
            return verified ? (
              <span
                key={s}
                title="Tasdiqlangan belgi — o‘chirib bo‘lmaydi"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ok-soft px-3 text-[13px] font-semibold text-ok"
              >
                ✓ {SKILL_LABEL[s]}
              </span>
            ) : (
              <label
                key={s}
                htmlFor={`profile-skill-${s}`}
                className="inline-flex h-9 cursor-pointer items-center rounded-full border border-rule px-3 text-[13px] text-muted transition hover:border-ink/30 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-sheet has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
              >
                <input id={`profile-skill-${s}`} type="checkbox" name="skills" value={s} defaultChecked={p.skills.includes(s)} className="sr-only" />
                {SKILL_LABEL[s]}
              </label>
            );
          })}
        </div>
        <p className="mt-2.5 text-[12.5px] text-muted">
          Yashil belgilar tasdiqlangan. Yangi ko‘nikma pasportga faqat qabul qilingan ish yoki mahorat sinovidan keyin belgi bo‘lib tushadi.
        </p>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="label mb-2">Xizmat paketlari</legend>
        {[...p.packages]
          .sort((a, b) => PACKAGE_TIERS.indexOf(a.tier) - PACKAGE_TIERS.indexOf(b.tier))
          .map((pk) => (
            <div key={pk.tier} className={cn("grid gap-3 rounded-2xl border bg-paper p-3.5", pk.tier === "standart" ? "border-ink/40" : "border-rule")}>
              <p className="text-[13.5px]">
                <b>{TIER_LABEL[pk.tier]}</b> <span className="text-muted">· {pk.title}</span>
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Narx, mln so‘m">
                  <input
                    id={`pk-${pk.tier}-price`}
                    name={`pk_${pk.tier}_price`}
                    defaultValue={toMln(pk.price)}
                    inputMode="decimal"
                    required
                    className={cn(inputClass, "font-mono")}
                  />
                </Field>
                <Field label="Muddat, kun">
                  <input
                    id={`pk-${pk.tier}-days`}
                    name={`pk_${pk.tier}_days`}
                    type="number"
                    min={1}
                    max={120}
                    step={1}
                    defaultValue={pk.days}
                    required
                    className={cn(inputClass, "font-mono")}
                  />
                </Field>
              </div>
              <Field label="Natijalar · har biri yangi qatorda">
                <textarea
                  id={`pk-${pk.tier}-items`}
                  name={`pk_${pk.tier}_items`}
                  rows={3}
                  defaultValue={pk.deliverables.join("\n")}
                  required
                  className={cn(inputClass, "resize-y text-[13.5px]")}
                />
              </Field>
            </div>
          ))}
        <p className="text-[12.5px] text-muted">Buyurtmachi paketni bir bosishda oladi: pul escrow’ga tushadi va 30 / 40 / 30 bosqichda sizga o‘tadi.</p>
      </fieldset>

      <SubmitButton size="lg" pendingText="Saqlanmoqda…">
        Saqlash
      </SubmitButton>
    </ActionForm>
  );
}

export function EditProfileButton({ profile }: { profile: EditableProfile }) {
  return (
    <Modal
      title="Profilni tahrirlash"
      wide
      trigger={(open) => (
        <Button variant="ghost" onClick={open}>
          Profilni tahrirlash
        </Button>
      )}
    >
      <EditForm p={profile} />
    </Modal>
  );
}
