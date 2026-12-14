"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Avatar, Button, Field, Ring, inputClass } from "@/components/ui/primitives";
import { acceptProposal, requestChanges, submitMilestone } from "@/lib/actions/deals";
import { cn, som } from "@/lib/format";
import { AUTO_RELEASE_HOURS, CUSTOMER_FEE_PCT } from "@/lib/rules";
import { MILESTONE_PLAN, planFor, splitTotal, type PlanStep } from "./plan";
import { PlanTape } from "./visuals";

// Client-side modals of the deal flow. Every action re-validates on the server.

/* ---------------- Tanlash: choose a proposal, fund escrow ---------------- */

export function ChooseProposalModal(props: {
  proposalId: string;
  /** user id: picks the persona photo for the avatar */
  designerId?: string;
  designerName: string;
  designerHue: number;
  designerMeta: string;
  score: number;
  price: number;
  days: number;
  balance: number;
  others: number;
  /** IP_OWNER_LABEL of the brief */
  ipLabel: string;
  /** milestone plan of this brief (planForBrief) */
  plan?: readonly PlanStep[];
}) {
  const first = props.designerName.split(" ")[0];
  return (
    <Modal
      title="Dizaynerni tanlash"
      description="Tasdiqlasangiz, shartnoma tuziladi va pul bosqichlarga bo‘linib escrow’ga tushadi."
      trigger={(open) => (
        <Button onClick={open} size="md" className="min-w-28">
          Tanlash
        </Button>
      )}
    >
      <ChooseBody {...props} first={first} />
    </Modal>
  );
}

function ChooseBody({
  proposalId,
  designerId,
  designerName,
  designerHue,
  designerMeta,
  score,
  price,
  days,
  balance,
  others,
  ipLabel,
  plan: steps,
  first,
}: Parameters<typeof ChooseProposalModal>[0] & { first: string }) {
  const close = useCloseModal();
  const plan = splitTotal(price, steps ?? MILESTONE_PLAN);
  // Customers pay no commission: escrow receives exactly the agreed price.
  const serviceFee = Math.round((price * CUSTOMER_FEE_PCT) / 100);
  const payNow = price + serviceFee;
  const after = balance - payNow;
  const short = after < 0;

  return (
    <ActionForm action={acceptProposal} onSuccess={close} className="grid gap-5">
      <input type="hidden" name="proposalId" value={proposalId} />

      <div className="flex items-center gap-3">
        <Avatar name={designerName} id={designerId} hue={designerHue} size={46} />
        <div className="min-w-0 flex-1">
          <p className="display truncate text-[21px] leading-tight">{designerName}</p>
          <p className="truncate text-[12.5px] text-muted">
            {designerMeta} · {days} kun
          </p>
        </div>
        <Ring value={score} size="sm" />
      </div>

      <div className="pattern-paper rounded-2xl border border-rule p-4">
        <p className="label">Shartnoma summasi</p>
        <p className="display mt-1.5 text-[36px] leading-none [font-variant-numeric:lining-nums_tabular-nums] sm:text-[42px]">
          {som(price).replace(" so‘m", "")} <span className="font-sans text-[15px] font-medium text-muted">so‘m</span>
        </p>
        <div className="mt-4">
          <PlanTape items={plan.map((m) => ({ id: `p${m.order}`, title: m.title, pct: m.pct, status: "held" as const }))} />
        </div>
        <ol className="mt-3 grid gap-3">
          {plan.map((m) => {
            const step = planFor(m);
            return (
              <li key={m.order} className="grid gap-1">
                <div className="flex items-baseline gap-2 text-[13.5px]">
                  <span className="font-mono text-[11px] text-muted">0{m.order}</span>
                  <span className="min-w-0 truncate font-medium">{m.title}</span>
                  <span aria-hidden className="seam mx-1 min-w-4 flex-1 translate-y-[-3px]" />
                  <span className="font-mono text-[12px] text-muted">{m.pct}%</span>
                  <b className="flex-none text-right font-mono text-[12.5px] font-semibold [font-variant-numeric:tabular-nums]">{som(m.amount).replace(" so‘m", "")}</b>
                </div>
                {step && (
                  <p className="pl-6 text-[12px] leading-snug text-muted">
                    {step.checklist.join(" · ")} <span className="font-mono text-[11px]">· {step.formats.join("/")}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <dl className="mt-4 grid gap-1.5 border-t border-dashed border-rule pt-3 text-[13px]">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0">
              Xizmat haqi <span className="text-muted">· buyurtmachidan komissiya olinmaydi</span>
            </dt>
            <dd className="flex-none font-mono text-[12.5px] font-semibold text-ok [font-variant-numeric:tabular-nums]">{som(serviceFee)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0 font-semibold">Escrow’ga to‘laysiz</dt>
            <dd className="flex-none font-mono text-[13px] font-semibold [font-variant-numeric:tabular-nums]">{som(payNow)}</dd>
          </div>
        </dl>
        <p className="mt-1.5 text-[12px] leading-snug text-muted">Aynan shartnoma summasi, ustiga hech narsa qo‘shilmaydi. Platforma komissiyasi dizayner to‘lovidan ushlanadi.</p>
      </div>

      <ul className="grid gap-2 text-[13.5px]">
        <li className="flex gap-2.5">
          <span aria-hidden className="text-ok">✓</span>
          <span>
            <b className="font-semibold">NDA avtomatik imzolanadi.</b> <span className="text-muted">Fayllar faqat ikki tomon o‘rtasida qoladi.</span>
          </span>
        </li>
        <li className="flex gap-2.5">
          <span aria-hidden className="text-ok">✓</span>
          <span className="text-muted">Har bir bosqichni qabul qilganingizda o‘sha qism {first}ga o‘tadi va asl fayl ochiladi. Qolgani escrow’da turadi.</span>
        </li>
        <li className="flex gap-2.5">
          <span aria-hidden className="text-ok">✓</span>
          <span className="text-muted">
            Topshirilgan bosqichni {AUTO_RELEASE_HOURS} soat ichida qabul qiling yoki izoh bilan qaytaring, aks holda to‘lov avtomatik o‘tadi.
          </span>
        </li>
        <li className="flex gap-2.5">
          <span aria-hidden className="text-ok">©</span>
          <span>
            <b className="font-semibold">Mualliflik huquqi:</b> <span className="text-muted">{ipLabel}.</span>
          </span>
        </li>
        {others > 0 && (
          <li className="flex gap-2.5">
            <span aria-hidden className="text-muted">○</span>
            <span className="text-muted">Qolgan {others} ta ariza muloyim xabar bilan yopiladi.</span>
          </li>
        )}
      </ul>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-2xl border border-rule p-3.5">
        <div className="min-w-0">
          <p className="label">Balans hozir</p>
          <p className="mt-1 truncate font-mono text-[13.5px] font-semibold [font-variant-numeric:tabular-nums]">{som(balance)}</p>
        </div>
        <span aria-hidden className="text-muted">
          →
        </span>
        <div className="min-w-0 text-right">
          <p className="label">Tasdiqlangach</p>
          <p className={cn("mt-1 truncate font-mono text-[13.5px] font-semibold [font-variant-numeric:tabular-nums]", short ? "text-rose" : "text-ink")}>
            {short ? "yetmaydi" : som(after)}
          </p>
        </div>
      </div>

      {short && (
        <p role="alert" className="rounded-2xl bg-rose-soft px-4 py-3 text-[13.5px] text-rose">
          Balansingiz yetarli emas: yana <b>{som(-after)}</b> kerak. Hisobni to‘ldiring yoki boshqa arizani ko‘rib chiqing.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={close}>
          Bekor qilish
        </Button>
        {short ? (
          <Button type="button" disabled>
            Balans yetarli emas
          </Button>
        ) : (
          <SubmitButton pendingText="Shartnoma tuzilmoqda…">Tasdiqlash · escrow’ga o‘tkazish</SubmitButton>
        )}
      </div>
    </ActionForm>
  );
}

/* ---------------- Topshirish: designer delivers a milestone ---------------- */

export function SubmitMilestoneModal({
  milestoneId,
  title,
  amount,
  resubmit = false,
  checklist,
  formats,
  feePct,
}: {
  milestoneId: string;
  title: string;
  /** what reaches the designer (after commission when feePct is given) */
  amount: number;
  feePct?: number;
  resubmit?: boolean;
  checklist: string[];
  formats: string[];
}) {
  return (
    <Modal
      title={resubmit ? "Qayta topshirish" : "Bosqichni topshirish"}
      description={`«${title}» · qabul qilinsa ${som(amount)} sizga o‘tadi${feePct ? ` (komissiya ${feePct}% ushlangach)` : ""}`}
      trigger={(open) => (
        <Button onClick={open} variant="solid">
          {resubmit ? "↺ Qayta topshirish" : "Topshirish"}
        </Button>
      )}
    >
      <SubmitBody milestoneId={milestoneId} checklist={checklist} formats={formats} />
    </Modal>
  );
}

function SubmitBody({ milestoneId, checklist, formats }: { milestoneId: string; checklist: string[]; formats: string[] }) {
  const close = useCloseModal();
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [ticked, setTicked] = useState<boolean[]>(() => checklist.map(() => false));
  const allTicked = ticked.every(Boolean);
  const fileId = `file-${milestoneId}`;
  const noteId = `note-${milestoneId}`;

  return (
    <ActionForm action={submitMilestone} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="milestoneId" value={milestoneId} />
      <div className="grid gap-1.5">
        <span className="label">Fayl</span>
        <label
          htmlFor={fileId}
          className={cn(
            "pattern-paper grid cursor-pointer place-items-center gap-1 rounded-2xl border border-dashed px-4 py-7 text-center transition focus-within:border-accent hover:border-ink/40",
            file ? "border-accent" : "border-rule",
          )}
        >
          <input
            id={fileId}
            name="file"
            type="file"
            required
            accept="image/*,.pdf,.dxf,.zprj,.ai,.svg,.dst,.xlsx,.zip"
            className="sr-only"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              setFile(f ? { name: f.name, size: f.size } : null);
            }}
          />
          {file ? (
            <>
              <span className="max-w-full truncate font-mono text-[13px] font-semibold">{file.name}</span>
              <span className="text-[12px] text-muted">{file.size >= 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`} · boshqasini tanlash</span>
            </>
          ) : (
            <>
              <span className="display text-[19px]">Faylni tanlang</span>
              <span className="text-[12.5px] text-muted">
                {formats.length ? `Kutilgan format: ${formats.join(" · ")}` : "PNG, JPG, PDF, DXF, AI, ZPRJ"} · 10 MB gacha
              </span>
            </>
          )}
        </label>
      </div>
      {checklist.length > 0 && (
        <fieldset className="grid gap-2 rounded-2xl border border-rule p-3.5">
          <legend className="label px-1">Bosqich tarkibi · hammasini belgilang</legend>
          {checklist.map((c, i) => {
            const id = `chk-${milestoneId}-${i}`;
            return (
              <label key={c} htmlFor={id} className="flex cursor-pointer items-start gap-2.5 text-[13.5px]">
                <input
                  id={id}
                  type="checkbox"
                  name="check"
                  value={String(i)}
                  checked={ticked[i] ?? false}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setTicked((xs) => xs.map((x, j) => (j === i ? on : x)));
                  }}
                  className="mt-0.5 h-4 w-4 flex-none accent-accent"
                />
                <span className={ticked[i] ? "text-ink" : "text-muted"}>{c}</span>
              </label>
            );
          })}
        </fieldset>
      )}
      <Field label="Izoh (ixtiyoriy)">
        <textarea id={noteId} name="note" rows={3} maxLength={800} className={inputClass} placeholder="Nima topshirilyapti, nimaga e’tibor berish kerak" />
      </Field>
      <p className="flex gap-2.5 rounded-2xl bg-accent-soft px-4 py-3 text-[13px] text-accent">
        <span aria-hidden>◆</span>
        <span>
          Fayl SHA-256 bilan muhrlanadi. Buyurtmachi to‘lovgacha uni faqat suv belgili ko‘rinishda ko‘radi; {AUTO_RELEASE_HOURS} soatda javob bo‘lmasa, pul sizga avtomatik o‘tadi.
        </span>
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={close}>
          Bekor qilish
        </Button>
        {allTicked ? (
          <SubmitButton pendingText="Muhrlanmoqda…">Topshirish va muhrlash</SubmitButton>
        ) : (
          <Button type="button" disabled title="Avval ro‘yxatdagi barcha bandlarni belgilang">
            Topshirish va muhrlash
          </Button>
        )}
      </div>
    </ActionForm>
  );
}

/* ---------------- Izoh bilan qaytarish: company sends a milestone back ---------------- */

export function RequestChangesModal({ milestoneId, title }: { milestoneId: string; title: string }) {
  return (
    <Modal
      title="Izoh bilan qaytarish"
      description={`«${title}» dizaynerga qaytadi. Pul escrow’da qoladi.`}
      trigger={(open) => (
        <Button onClick={open} variant="ghost">
          Izoh bilan qaytarish
        </Button>
      )}
    >
      <ChangesBody milestoneId={milestoneId} />
    </Modal>
  );
}

function ChangesBody({ milestoneId }: { milestoneId: string }) {
  const close = useCloseModal();
  const id = `changes-${milestoneId}`;
  return (
    <ActionForm action={requestChanges} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="milestoneId" value={milestoneId} />
      <Field label="Nimani o‘zgartirish kerak" hint="Aniq yozing: o‘lcham, detal, fayl formati.">
        <textarea id={id} name="note" rows={4} required minLength={5} maxLength={800} className={inputClass} placeholder="Masalan: yoqa balandligini 1 sm ga kamaytiring, XL o‘lchamini qayta tekshiring" />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={close}>
          Bekor qilish
        </Button>
        <SubmitButton pendingText="Yuborilmoqda…">Qaytarish</SubmitButton>
      </div>
    </ActionForm>
  );
}
