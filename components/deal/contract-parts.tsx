import Link from "next/link";
import type { Brief, Contract, Milestone, Proposal, Review, StageType } from "@/lib/types";
import type { CompanyView, DesignerView } from "@/lib/queries";
import { SKILL_LABEL } from "@/lib/labels";
import { cn, dateUz, dayMonth, shortHash, som, stamp } from "@/lib/format";
import { approveMilestone, leaveReview } from "@/lib/actions/deals";
import { StageThumb } from "@/components/art/art";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Avatar, Card, Field, inputClass } from "@/components/ui/primitives";
import { isReturned } from "./plan";
import { MilestoneStatus, Seal, StarInput } from "./visuals";
import { RequestChangesModal, SubmitMilestoneModal } from "./modals";

// Server sections of /contracts/[id].

const THUMB: Record<number, StageType> = { 1: "sketch", 2: "pattern", 3: "sample" };

/* ---------------- milestone timeline ---------------- */

export function MilestoneItem({
  m,
  role,
  isCurrent,
  last,
  active,
  image,
}: {
  m: Milestone;
  role: "designer" | "company";
  isCurrent: boolean;
  last: boolean;
  active: boolean;
  image: boolean;
}) {
  const returned = isReturned(m);
  const delivered = Boolean(m.sha256 && m.submittedAt);
  const focus = active && ((role === "designer" && isCurrent && m.status === "held") || (role === "company" && m.status === "submitted"));

  return (
    <li className="grid grid-cols-[36px_minmax(0,1fr)] gap-3 sm:gap-4">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "grid h-9 w-9 flex-none place-items-center rounded-full border font-mono text-[12px] font-semibold",
            m.status === "paid"
              ? "border-ok bg-ok-soft text-ok"
              : m.status === "submitted"
                ? "border-accent bg-accent-soft text-accent"
                : isCurrent && active
                  ? "border-ink bg-ink text-sheet"
                  : "border-rule bg-sheet text-muted",
          )}
        >
          {m.status === "paid" ? "✓" : String(m.order).padStart(2, "0")}
        </span>
        {!last && <span aria-hidden className="my-1 w-0 flex-1 border-l-[1.5px] border-dashed border-rule" />}
      </div>

      <Card className={cn("mb-4 min-w-0 p-4 sm:p-5", focus && "border-ink/35 shadow-soft")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="label">
              {m.order}-bosqich · {m.pct}%
            </p>
            <h3 className="display mt-1 text-[22px] leading-tight">{m.title}</h3>
          </div>
          <div className="flex-none text-right">
            <p className="display text-[22px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{som(m.amount).replace(" so‘m", "")}</p>
            <p className="mt-1 font-mono text-[10.5px] text-muted">so‘m</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <MilestoneStatus status={m.status} returned={returned} />
          {m.status === "paid" && m.paidAt && <span className="font-mono text-[12px] text-muted">{dayMonth(m.paidAt)} dizaynerga o‘tdi</span>}
          {m.status === "submitted" && m.submittedAt && <span className="font-mono text-[12px] text-muted">{dayMonth(m.submittedAt)} topshirildi</span>}
          {m.status === "held" && !returned && <span className="text-[12.5px] text-muted">Pul platformada saqlanmoqda</span>}
        </div>

        {returned && (m.changeNote ?? m.note) && (
          <div className="mt-4 rounded-xl bg-rose-soft px-4 py-3 text-[13.5px] text-rose">
            <p className="label text-rose!">
              Buyurtmachi izohi{m.returnedAt ? ` · ${dayMonth(m.returnedAt)}` : ""}
            </p>
            <p className="mt-1 leading-relaxed">{m.changeNote ?? m.note}</p>
          </div>
        )}

        {delivered && (
          <div className="mt-4 grid gap-3 border-t border-rule pt-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
            {m.fileUrl ? (
              <StageThumb type={THUMB[m.order] ?? "sketch"} fileUrl={m.fileUrl} isImage={image} fileName={m.fileName} className="aspect-[4/3] w-full" />
            ) : (
              <StageThumb type={THUMB[m.order] ?? "sketch"} className="aspect-[4/3] w-full" />
            )}
            <div className="grid min-w-0 content-start gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="max-w-full truncate font-mono text-[13px] font-semibold">{m.fileName ?? "topshiriq"}</span>
                {m.fileUrl ? (
                  // data: URLs can't be opened in a new tab, so they download under the original name
                  <a href={m.fileUrl} download={m.fileName ?? "topshiriq"} className="text-[12.5px] font-semibold text-accent underline-offset-4 hover:underline">
                    Yuklab olish ↓
                  </a>
                ) : null}
              </div>
              {!m.fileUrl && <p className="text-[12px] text-muted">Faylning o‘zi bu demo nusxada saqlanmagan. Nomi, vaqti va muhri saqlangan.</p>}
              {returned && <p className="label">Oldingi versiya</p>}
              {m.note && <p className="text-[13.5px] leading-relaxed text-muted">«{m.note}»</p>}
              {m.sha256 && m.submittedAt && <Seal at={m.submittedAt} sha={m.sha256} />}
              {m.status === "paid" && <p className="text-[12.5px] font-semibold text-ok">✓ Buyurtmachi qabul qildi</p>}
            </div>
          </div>
        )}

        <Actions m={m} role={role} isCurrent={isCurrent} active={active} returned={returned} />
      </Card>
    </li>
  );
}

function Actions({ m, role, isCurrent, active, returned }: { m: Milestone; role: "designer" | "company"; isCurrent: boolean; active: boolean; returned: boolean }) {
  if (!active || m.status === "paid") return null;
  const row = "mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-4";

  if (role === "designer") {
    if (m.status === "submitted") return <p className={cn(row, "text-[13px] text-muted")}>● Buyurtmachi tekshirmoqda. Qabul qilinsa {som(m.amount)} sizga o‘tadi.</p>;
    if (!isCurrent) return <p className={cn(row, "text-[13px] text-muted")}>Oldingi bosqich qabul qilingach ochiladi.</p>;
    return (
      <div className={row}>
        <SubmitMilestoneModal milestoneId={m.id} title={m.title} amount={m.amount} resubmit={returned} />
        <span className="text-[12.5px] text-muted">{returned ? "Izohni hisobga olib, yangi faylni yuklang" : "Fayl yuklanganda muhrlanadi"}</span>
      </div>
    );
  }

  if (m.status === "submitted") {
    return (
      <div className={cn(row, "justify-between")}>
        <p className="text-[12.5px] text-muted">Qabul qilsangiz, {som(m.amount)} escrow’dan dizaynerga o‘tadi.</p>
        <div className="flex flex-wrap gap-2">
          <RequestChangesModal milestoneId={m.id} title={m.title} />
          <ActionForm action={approveMilestone}>
            <input type="hidden" name="milestoneId" value={m.id} />
            <SubmitButton pendingText="O‘tkazilmoqda…">Qabul qilish va to‘lash</SubmitButton>
          </ActionForm>
        </div>
      </div>
    );
  }
  return (
    <p className={cn(row, "text-[13px] text-muted")}>
      {returned ? "Dizayner izohingiz bo‘yicha qayta ishlamoqda." : isCurrent ? "Dizayner shu bosqich ustida ishlamoqda." : "Oldingi bosqichdan keyin boshlanadi."}
    </p>
  );
}

/* ---------------- parties strip ---------------- */

export function Parties({ company, designer }: { company?: CompanyView; designer?: DesignerView }) {
  return (
    <div className="grid items-center gap-3 rounded-2xl border border-rule bg-sheet p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5 sm:p-5">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={company?.user.name ?? "?"} hue={company?.user.hue} size={42} />
        <div className="min-w-0">
          <p className="label">Buyurtmachi</p>
          <p className="truncate text-[15px] font-semibold">{company?.user.name ?? "—"}</p>
        </div>
      </div>
      <div aria-hidden className="hidden items-center gap-2 sm:flex">
        <span className="seam w-10" />
        <span className="rounded-full border border-rule px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">NDA</span>
        <span className="seam w-10" />
      </div>
      <div className="flex min-w-0 items-center gap-3 sm:justify-end sm:text-right">
        <Avatar name={designer?.user.name ?? "?"} hue={designer?.user.hue} size={42} className="sm:order-last" />
        <div className="min-w-0">
          <p className="label">Dizayner</p>
          {designer ? (
            <Link href={`/designers/view?slug=${designer.user.slug}`} className="block truncate text-[15px] font-semibold underline-offset-4 hover:underline">
              {designer.user.name}
            </Link>
          ) : (
            <p className="text-[15px] font-semibold">—</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- event timeline ---------------- */

type Ev = { at: string; seq: number; title: string; detail?: string; tone: "ok" | "accent" | "rose" | "muted" };

export function buildEvents({
  brief,
  proposal,
  contract,
  milestones,
  review,
  designerName,
}: {
  brief?: Brief;
  proposal?: Proposal;
  contract: Contract;
  milestones: Milestone[];
  review?: Review;
  designerName: string;
}): Ev[] {
  const ev: Ev[] = [];
  let seq = 0;
  if (brief) ev.push({ at: brief.createdAt, seq: seq++, title: "Brief e’lon qilindi", detail: brief.aiFilled ? "AI bilan to‘ldirilgan" : undefined, tone: "muted" });
  if (proposal) ev.push({ at: proposal.createdAt, seq: seq++, title: `${designerName.split(" ")[0]} taklif yubordi`, detail: `${som(proposal.price)} · ${proposal.days} kun`, tone: "muted" });
  ev.push({ at: contract.createdAt, seq: seq++, title: "Shartnoma tuzildi", detail: `NDA imzolandi · ${som(contract.total)} escrow’ga tushdi`, tone: "accent" });
  for (const m of milestones) {
    if (m.submittedAt)
      ev.push({ at: m.submittedAt, seq: seq++, title: `«${m.title}» topshirildi`, detail: m.sha256 ? `Muhr ${shortHash(m.sha256)}` : undefined, tone: "accent" });
    if (m.returnedAt) ev.push({ at: m.returnedAt, seq: seq++, title: `«${m.title}» qaytarildi`, detail: "Izoh bilan, pul escrow’da", tone: "rose" });
    if (m.paidAt) ev.push({ at: m.paidAt, seq: seq++, title: `${som(m.amount)} o‘tkazildi`, detail: `«${m.title}» qabul qilindi`, tone: "ok" });
  }
  if (contract.status === "completed") {
    const lastPaid = milestones.map((m) => m.paidAt ?? "").sort().pop();
    if (lastPaid) ev.push({ at: lastPaid, seq: seq++, title: "Shartnoma yakunlandi", detail: "Mahorat pasportiga yozildi", tone: "ok" });
  }
  if (review) ev.push({ at: review.createdAt, seq: seq++, title: "Sharh qoldirildi", detail: "★".repeat(review.rating), tone: "ok" });
  return ev.sort((a, b) => b.at.localeCompare(a.at) || b.seq - a.seq);
}

export function EventTimeline({ events }: { events: Ev[] }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="display text-[22px]">Hodisalar</h2>
        <span className="label">{events.length} ta</span>
      </div>
      <ol className="grid">
        {events.map((e, i) => (
          <li key={`${e.at}-${e.seq}`} className="grid grid-cols-[14px_minmax(0,1fr)] gap-3">
            <div className="flex flex-col items-center pt-1.5">
              <span
                className={cn(
                  "h-2.5 w-2.5 flex-none rounded-full",
                  e.tone === "ok" ? "bg-ok" : e.tone === "accent" ? "bg-accent" : e.tone === "rose" ? "bg-rose" : "bg-rule",
                )}
              />
              {i < events.length - 1 && <span aria-hidden className="mt-1 w-px flex-1 bg-rule" />}
            </div>
            <div className="min-w-0 pb-4">
              <p className="text-[13.5px] font-semibold leading-snug">{e.title}</p>
              {e.detail && <p className="mt-0.5 text-[12.5px] text-muted">{e.detail}</p>}
              <p className="mt-0.5 font-mono text-[11px] text-muted">{stamp(e.at)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/* ---------------- completion + review ---------------- */

export function CompletedBanner({ total, skills, role, firstName }: { total: number; skills: Brief["skills"]; role: "designer" | "company"; firstName: string }) {
  return (
    <section className="rise grid gap-3 overflow-hidden rounded-3xl bg-ink p-6 text-sheet sm:p-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Shartnoma yakunlandi</p>
      <p className="display text-[30px] leading-[1.05] sm:text-[40px]">{som(total)} to‘liq to‘landi</p>
      <p className="max-w-xl text-[14.5px] opacity-80">
        {role === "designer"
          ? "Qabul qilingan ish Mahorat pasportingizga yozildi. Bu belgilarni faqat tasdiqlangan ish beradi."
          : `Ish ${firstName}ning Mahorat pasportiga tasdiqlangan ish sifatida yozildi.`}
      </p>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <span key={s} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-sheet/15 px-2.5 text-[12.5px] font-semibold">
              ✓ {SKILL_LABEL[s]}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

export function ReviewForm({ contractId, firstName }: { contractId: string; firstName: string }) {
  return (
    <Card className="p-5 sm:p-6">
      <p className="label text-accent!">Yakuniy qadam</p>
      <h2 className="display mt-2 text-[26px] leading-tight">{firstName} bilan ishlash qanday bo‘ldi?</h2>
      <p className="mt-1 text-[13.5px] text-muted">Sharh dizayner profilida chiqadi va keyingi brieflardagi moslik reytingiga ta’sir qiladi.</p>
      <ActionForm action={leaveReview} className="mt-5 grid gap-4">
        <input type="hidden" name="contractId" value={contractId} />
        <StarInput idPrefix={`rate-${contractId}`} />
        <Field label="Sharh">
          <textarea
            id="review-text"
            name="text"
            rows={4}
            required
            minLength={10}
            maxLength={1000}
            className={inputClass}
            placeholder="Sifat, muddat, muloqot. Boshqa buyurtmachilarga nima foydali?"
          />
        </Field>
        <div>
          <SubmitButton>Sharhni yuborish</SubmitButton>
        </div>
      </ActionForm>
    </Card>
  );
}

export function ReviewCard({ review, companyName }: { review: Review; companyName: string }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label">Buyurtmachi sharhi</p>
        <span className="font-mono text-[11px] text-muted">{dateUz(review.createdAt)}</span>
      </div>
      <p className="mt-2 text-[22px] leading-none tracking-[0.08em] text-warn" aria-label={`${review.rating} yulduz`}>
        {"★".repeat(review.rating)}
        <span className="text-rule">{"★".repeat(5 - review.rating)}</span>
      </p>
      <blockquote className="display mt-3 text-[19px] italic leading-snug">«{review.text}»</blockquote>
      <p className="mt-2 text-[13px] text-muted">— {companyName}</p>
    </Card>
  );
}
