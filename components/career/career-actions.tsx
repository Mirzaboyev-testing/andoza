"use client";

import { useState } from "react";
import type { JobType, Skill } from "@/lib/types";
import { JOB_TYPE_LABEL, SKILL_LABEL } from "@/lib/labels";
import { cn } from "@/lib/format";
import { applyJob, createJob, joinCompetition, submitChallenge } from "@/lib/actions/career";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Button, inputClass } from "@/components/ui/primitives";

/* ---------------- Mahorat sinovi ---------------- */

function ChallengeForm({ id, skill }: { id: string; skill: Skill }) {
  const close = useCloseModal();
  const [file, setFile] = useState("");
  return (
    <ActionForm action={submitChallenge} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="challengeId" value={id} />
      <div className="grid gap-1.5">
        <label htmlFor={`ch-file-${id}`} className="label">
          Ish fayli
        </label>
        <input
          id={`ch-file-${id}`}
          name="file"
          type="file"
          required
          accept=".pdf,.dxf,.png,.jpg,.jpeg,.ai,.svg,.zip,.xlsx,.zprj"
          onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")}
          className="peer sr-only"
        />
        <label
          htmlFor={`ch-file-${id}`}
          className="pattern-paper grid cursor-pointer place-items-center gap-1 rounded-2xl border border-dashed border-rule px-4 py-7 text-center transition hover:border-accent peer-focus-visible:border-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30"
        >
          <span className="display text-[19px]">{file || "Faylni tanlang"}</span>
          <span className="text-[12.5px] text-muted">PDF, DXF, PNG, AI yoki ZIP · 10 MB gacha</span>
        </label>
      </div>
      <p className="text-[12.5px] text-muted">
        Fayl SHA-256 bilan muhrlanadi. Qabul qilinsa, pasportingizga <b className="text-ink">✓ {SKILL_LABEL[skill]}</b> belgisi tushadi.
      </p>
      <SubmitButton size="lg" pendingText="Tekshirilmoqda…">
        Topshirish
      </SubmitButton>
    </ActionForm>
  );
}

export function ChallengeStart({
  id,
  title,
  skill,
  minutes,
  description,
}: {
  id: string;
  title: string;
  skill: Skill;
  minutes?: number;
  description: string;
}) {
  return (
    <Modal
      title={title}
      description={`Mahorat sinovi · ${SKILL_LABEL[skill]}${minutes ? ` · ${minutes} daqiqa` : ""}`}
      trigger={(open) => (
        <Button onClick={open} size="md">
          Boshlash
        </Button>
      )}
    >
      <div className="mb-5 rounded-2xl border border-rule bg-paper p-4">
        <p className="label mb-1.5">Topshiriq</p>
        <p className="text-[14.5px] leading-relaxed">{description}</p>
        <ol className="mt-3 grid gap-1 font-mono text-[11.5px] text-muted">
          <li>01 · Topshiriqni bajaring{minutes ? ` (${minutes} daqiqa)` : ""}</li>
          <li>02 · Natijani bitta fayl qilib yuklang</li>
          <li>03 · Belgi Mahorat pasportiga tushadi</li>
        </ol>
      </div>
      <ChallengeForm id={id} skill={skill} />
    </Modal>
  );
}

/* ---------------- Tanlov ---------------- */

export function JoinCompetition({ id }: { id: string }) {
  return (
    <ActionForm action={joinCompetition}>
      <input type="hidden" name="challengeId" value={id} />
      <SubmitButton variant="solid" pendingText="Yozilmoqda…">
        Qatnashish
      </SubmitButton>
    </ActionForm>
  );
}

/* ---------------- Vakansiyaga ariza ---------------- */

function ApplyForm({ jobId }: { jobId: string }) {
  const close = useCloseModal();
  return (
    <ActionForm action={applyJob} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="jobId" value={jobId} />
      <div className="grid gap-1.5">
        <label htmlFor={`apply-note-${jobId}`} className="label">
          Qisqa xat
        </label>
        <textarea
          id={`apply-note-${jobId}`}
          name="note"
          rows={4}
          maxLength={1000}
          placeholder="Tajribangiz, qaysi ishlaringiz mos, qachondan boshlay olasiz."
          className={cn(inputClass, "resize-y")}
        />
      </div>
      <p className="text-[12.5px] text-muted">Profilingiz, jarayon kartalaringiz va Mahorat pasportingiz arizaga avtomatik biriktiriladi.</p>
      <SubmitButton size="lg">Ariza yuborish</SubmitButton>
    </ActionForm>
  );
}

export function ApplyJob({ jobId, title, company, salary }: { jobId: string; title: string; company: string; salary: string }) {
  return (
    <Modal
      title={title}
      description={`${company} · ${salary}`}
      trigger={(open) => (
        <Button onClick={open} variant="solid">
          Ariza yuborish
        </Button>
      )}
    >
      <ApplyForm jobId={jobId} />
    </Modal>
  );
}

/* ---------------- Vakansiya qo‘shish (kompaniya) ---------------- */

function JobForm({ city }: { city: string }) {
  const close = useCloseModal();
  const [type, setType] = useState<JobType>("doimiy");
  const [skills, setSkills] = useState<Skill[]>([]);
  // controlled: React resets uncontrolled fields after every action, even a failed validation
  const [f, setF] = useState({ title: "", city, salary: "", description: "" });
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value })) });
  return (
    <ActionForm action={createJob} onSuccess={close} className="grid gap-4">
      <div className="grid gap-1.5">
        <label htmlFor="job-title" className="label">
          Lavozim
        </label>
        <input id="job-title" name="title" required minLength={3} maxLength={80} placeholder="Masalan, Texnik dizayner" className={inputClass} {...bind("title")} />
      </div>
      <fieldset className="grid gap-2">
        <legend className="label mb-1.5">Ish turi</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(JOB_TYPE_LABEL) as JobType[]).map((t) => (
            <label
              key={t}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent/40",
                type === t ? "bg-ink text-sheet" : "border border-rule bg-paper text-ink hover:border-ink/40",
              )}
            >
              <input id={`job-type-${t}`} type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
              {JOB_TYPE_LABEL[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor="job-city" className="label">
            Shahar
          </label>
          <input id="job-city" name="city" className={inputClass} {...bind("city")} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="job-salary" className="label">
            Maosh
          </label>
          <input id="job-salary" name="salary" placeholder="8–12 mln so‘m/oy" className={inputClass} {...bind("salary")} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="job-desc" className="label">
          Vazifalar
        </label>
        <textarea id="job-desc" name="description" required minLength={10} rows={3} placeholder="Nima qiladi, kim bilan ishlaydi." className={cn(inputClass, "resize-y")} {...bind("description")} />
      </div>
      <fieldset className="grid gap-2">
        <legend className="label mb-1.5">Kerakli mahorat</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SKILL_LABEL) as Skill[]).map((s) => {
            const on = skills.includes(s);
            return (
              <label
                key={s}
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent/40",
                  on ? "bg-accent-soft font-semibold text-accent" : "border border-rule text-muted hover:text-ink",
                )}
              >
                <input
                  id={`job-skill-${s}`}
                  type="checkbox"
                  name="skills"
                  value={s}
                  checked={on}
                  onChange={() => setSkills((xs) => (on ? xs.filter((x) => x !== s) : [...xs, s]))}
                  className="sr-only"
                />
                {on && <span aria-hidden>✓</span>}
                {SKILL_LABEL[s]}
              </label>
            );
          })}
        </div>
        <p className="text-[12px] text-muted">Shu belgilar pasportida bor bo‘sh dizaynerlarga xabar boradi.</p>
      </fieldset>
      <SubmitButton size="lg">E’lon qilish</SubmitButton>
    </ActionForm>
  );
}

export function CreateJob({ city }: { city: string }) {
  return (
    <Modal
      wide
      title="Yangi vakansiya"
      description="Arizalar profil va Mahorat pasporti bilan keladi."
      trigger={(open) => (
        <Button onClick={open} variant="solid">
          + Vakansiya qo‘shish
        </Button>
      )}
    >
      <JobForm city={city} />
    </Modal>
  );
}
