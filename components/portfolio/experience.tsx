"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import type { ExperienceItem, ExperienceKind } from "@/lib/types";
import { EXPERIENCE_KIND_LABEL } from "@/lib/rules";
import { isOngoing } from "@/lib/queries";
import { cn, initials } from "@/lib/format";
import { addExperience, removeExperience } from "@/lib/actions/profile";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Button, Card, Chip, Field, inputClass } from "@/components/ui/primitives";

// "Tajriba": LinkedIn-style timeline on the designer profile — work, education,
// certificates and contests. The owner adds and removes items here.

export const EXPERIENCE_KINDS: ExperienceKind[] = ["ish", "talim", "sertifikat", "tanlov"];

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];

/** "2025-09" → "sen 2025", "2019" → "2019" */
function when(p: string): string {
  const m = Number(p.slice(5, 7));
  return p.length > 4 && m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${p.slice(0, 4)}` : p.slice(0, 4);
}

/** "2019 – 2025", "2025 – hozirgacha", or a single date for certificates and contests. */
export function periodLabel(x: ExperienceItem): string {
  if (x.to) return x.to === x.from ? when(x.from) : `${when(x.from)} – ${when(x.to)}`;
  return isOngoing(x) ? `${when(x.from)} – hozirgacha` : when(x.from);
}

/** "6 yil", "1 yil 3 oy", "8 oy" — only for work and study. Month detail only when both ends have it. */
export function durationLabel(x: ExperienceItem, now = new Date()): string | undefined {
  if (x.kind !== "ish" && x.kind !== "talim") return undefined;
  const endP = x.to ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const precise = x.from.length > 4 && endP.length > 4;
  if (!precise) {
    const years = Number(endP.slice(0, 4)) - Number(x.from.slice(0, 4));
    return years >= 1 ? `${years} yil` : "1 yildan kam";
  }
  const months = (Number(endP.slice(0, 4)) - Number(x.from.slice(0, 4))) * 12 + Number(endP.slice(5, 7)) - Number(x.from.slice(5, 7)) + 1;
  if (months < 12) return `${Math.max(1, months)} oy`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? `${y} yil ${m} oy` : `${y} yil`;
}

/** Square "logo" with the organisation's initials (no real logos in the demo). */
function OrgMark({ org, size = "md" }: { org: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pattern-paper grid flex-none place-items-center rounded-xl border border-rule font-display font-semibold text-ink",
        size === "sm" ? "h-9 w-9 text-[13px]" : "h-11 w-11 text-[15px]",
      )}
    >
      {initials(org.replace(/[«»"“”(),.]/g, " ")) || "·"}
    </span>
  );
}

/* ---------------- Timeline (Tajriba tab) ---------------- */

export function ExperienceTimeline({ items, owner = false, languages = [] }: { items: ExperienceItem[]; owner?: boolean; languages?: string[] }) {
  const groups = EXPERIENCE_KINDS.map((kind) => ({ kind, list: items.filter((x) => x.kind === kind) })).filter((g) => g.list.length > 0);
  return (
    <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
      {groups.map(({ kind, list }) => (
        <Card key={kind} className="p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h3 className="display text-[22px] leading-tight">{EXPERIENCE_KIND_LABEL[kind]}</h3>
            <span className="label">{list.length} ta</span>
          </div>
          <ol>
            {list.map((x, i) => (
              <TimelineRow key={x.id} x={x} last={i === list.length - 1} owner={owner} />
            ))}
          </ol>
        </Card>
      ))}
      {languages.length > 0 && (
        <Card className="p-5 sm:p-6">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h3 className="display text-[22px] leading-tight">Tillar</h3>
            <span className="label">{languages.length} ta</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {languages.map((l) => (
              <Chip key={l}>{l}</Chip>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function TimelineRow({ x, last, owner }: { x: ExperienceItem; last: boolean; owner: boolean }) {
  const dur = durationLabel(x);
  return (
    <li className="grid grid-cols-[44px_minmax(0,1fr)] gap-3.5">
      <div className="flex flex-col items-center">
        <OrgMark org={x.org} />
        {!last && <span aria-hidden className="my-1.5 w-0 flex-1 border-l-[1.5px] border-dashed border-rule" />}
      </div>
      <div className={cn("min-w-0", !last && "pb-5")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[15.5px] font-semibold leading-snug">{x.title}</p>
            <p className="mt-0.5 text-[13.5px] text-muted">{x.org}</p>
          </div>
          {owner && <RemoveExperienceButton id={x.id} title={x.title} />}
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11.5px] text-muted">
          <span>{periodLabel(x)}</span>
          {dur && (
            <>
              <span aria-hidden>·</span>
              <span>{dur}</span>
            </>
          )}
          {isOngoing(x) && <span className="rounded-full bg-ok-soft px-2 py-0.5 font-sans text-[11px] font-semibold text-ok">Hozir</span>}
        </p>
        {x.note && <p className="mt-2 max-w-xl text-[14px] leading-relaxed">{x.note}</p>}
      </div>
    </li>
  );
}

/* ---------------- Short preview (Umumiy tab) ---------------- */

export function ExperiencePreview({ items, href, owner = false }: { items: ExperienceItem[]; href: string; owner?: boolean }) {
  const shown = items.slice(0, 3);
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 className="display text-[22px] leading-tight">Tajriba</h2>
        {items.length > 0 && <span className="label">{items.length} ta yozuv</span>}
      </div>
      {shown.length ? (
        <ul className="grid gap-3.5">
          {shown.map((x) => (
            <li key={x.id} className="flex min-w-0 gap-3">
              <OrgMark org={x.org} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold leading-snug">{x.title}</p>
                <p className="truncate text-[12.5px] text-muted">
                  {x.org} · <span className="font-mono text-[11.5px]">{periodLabel(x)}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13.5px] text-muted">
          {owner ? "Ish joylari, o‘qish va sertifikatlarni qo‘shing — buyurtmachilar tajribangizni bir qarashda ko‘radi." : "Dizayner hali tajriba qo‘shmagan."}
        </p>
      )}
      <Link href={href} className="mt-auto w-fit pt-4 text-[13px] font-semibold text-accent hover:underline">
        {items.length > shown.length ? `Barcha tajriba (${items.length}) →` : owner ? "Tajriba bo‘limiga →" : "Batafsil →"}
      </Link>
    </Card>
  );
}

/* ---------------- Tajriba qo‘shish (owner) ---------------- */

const TITLE_HINT: Record<ExperienceKind, { title: string; org: string }> = {
  ish: { title: "Masalan: Bosh konstruktor", org: "Masalan: Chirchiq tikuv fabrikasi" },
  talim: { title: "Masalan: Bakalavr, kostyum dizayni", org: "Masalan: To‘qimachilik instituti" },
  sertifikat: { title: "Masalan: CLO 3D Specialist", org: "Masalan: CLO Virtual Fashion" },
  tanlov: { title: "Masalan: «Navro‘z» kapsulasi, 2-o‘rin", org: "Masalan: Yosh dizaynerlar tanlovi" },
};

function AddExperienceForm() {
  const close = useCloseModal();
  const [kind, setKind] = useState<ExperienceKind>("ish");
  const oneOff = kind === "sertifikat" || kind === "tanlov";
  return (
    <ActionForm action={addExperience} onSuccess={close} className="grid gap-4">
      <fieldset>
        <legend className="label mb-2">Turi</legend>
        <div className="flex flex-wrap gap-1.5">
          {EXPERIENCE_KINDS.map((k) => (
            <label
              key={k}
              htmlFor={`xp-kind-${k}`}
              className="inline-flex h-9 cursor-pointer items-center rounded-full border border-rule px-3.5 text-[13px] text-muted transition hover:border-ink/30 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-sheet has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
            >
              <input
                id={`xp-kind-${k}`}
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => setKind(k)}
                className="sr-only"
              />
              {EXPERIENCE_KIND_LABEL[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={kind === "talim" ? "Daraja yoki yo‘nalish" : kind === "ish" ? "Lavozim" : "Nomi"}>
        <input id="xp-title" name="title" required minLength={2} maxLength={90} placeholder={TITLE_HINT[kind].title} className={inputClass} />
      </Field>
      <Field label={kind === "talim" ? "O‘quv yurti" : kind === "ish" ? "Tashkilot" : "Tashkilotchi"}>
        <input id="xp-org" name="org" required minLength={2} maxLength={100} placeholder={TITLE_HINT[kind].org} className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={oneOff ? "Sana" : "Boshlangan"} hint="2021 yoki 2021-09">
          <input id="xp-from" name="from" required inputMode="numeric" maxLength={7} placeholder="2021" className={cn(inputClass, "font-mono")} />
        </Field>
        <Field label="Tugagan" hint={oneOff ? "Shart emas" : "Bo‘sh qolsa — hozirgacha"}>
          <input id="xp-to" name="to" inputMode="numeric" maxLength={7} placeholder={oneOff ? "—" : "hozirgacha"} className={cn(inputClass, "font-mono")} />
        </Field>
      </div>
      <Field label="Izoh (ixtiyoriy)" hint="Nima qildingiz, qanday natija: 1–2 jumla">
        <textarea id="xp-note" name="note" rows={2} maxLength={300} className={cn(inputClass, "resize-none")} />
      </Field>
      <SubmitButton size="lg" pendingText="Saqlanmoqda…">
        Qo‘shish
      </SubmitButton>
    </ActionForm>
  );
}

export function AddExperienceButton({ variant = "ghost" }: { variant?: "ghost" | "solid" }) {
  return (
    <Modal
      title="Tajriba qo‘shish"
      description="Ish joyi, o‘qish, sertifikat yoki tanlov — profilingizdagi tajriba bo‘limida ko‘rinadi"
      trigger={(open) => (
        <Button variant={variant} onClick={open}>
          + Tajriba qo‘shish
        </Button>
      )}
    >
      <AddExperienceForm />
    </Modal>
  );
}

/* ---------------- O‘chirish (owner, two-step) ---------------- */

function RemoveExperienceButton({ id, title }: { id: string; title: string }) {
  const toast = useToast();
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();

  // The confirm step disarms itself after a few seconds.
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={armed ? `«${title}» o‘chirilishini tasdiqlang` : `«${title}» yozuvini o‘chirish`}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        start(async () => {
          const r = await removeExperience(id);
          toast(r.message ?? "", r.ok ? "ok" : "error");
          setArmed(false);
        });
      }}
      className={cn(
        "h-7 flex-none whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold transition disabled:opacity-50",
        armed ? "bg-rose text-sheet" : "text-muted hover:bg-rose-soft hover:text-rose",
      )}
    >
      {armed ? "Tasdiqlash" : "O‘chirish"}
    </button>
  );
}
