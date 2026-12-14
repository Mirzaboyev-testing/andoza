import Link from "next/link";
import type { Brief, Contract, Milestone, Proposal, Review, StageType } from "@/lib/types";
import type { CompanyView, DesignerView } from "@/lib/queries";
import { SKILL_LABEL } from "@/lib/labels";
import { AUTO_RELEASE_HOURS, CUSTOMER_FEE_PCT, splitPayout } from "@/lib/rules";
import type { ContractMoney } from "@/lib/earnings";
import { cn, dateUz, dayMonth, shortHash, som, stamp } from "@/lib/format";
import { approveMilestone, leaveReview, reviewCustomer } from "@/lib/actions/deals";
import { StageThumb } from "@/components/art/art";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Avatar, Card, Field, inputClass } from "@/components/ui/primitives";
import { fileExt, formatMatches, isReturned, planFor, type PlanStep } from "./plan";
import { MilestoneStatus, Seal, StarInput } from "./visuals";
import { RequestChangesModal, SubmitMilestoneModal } from "./modals";
import { AutoReleaseCountdown } from "./live";

// Sections of /contracts/view (rendered inside the client view).

const THUMB: Record<number, StageType> = { 1: "sketch", 2: "pattern", 3: "sample" };
const WM = "ANDOZA · TO‘LOVGACHA QULFLANGAN";

/* ---------------- milestone timeline ---------------- */

export function MilestoneItem({
  m,
  role,
  isCurrent,
  last,
  active,
  image,
  feePct,
}: {
  m: Milestone;
  role: "designer" | "company";
  isCurrent: boolean;
  last: boolean;
  active: boolean;
  image: boolean;
  /** contract commission, shown to the designer as the net payout */
  feePct?: number;
}) {
  const returned = isReturned(m);
  const delivered = Boolean(m.sha256 && m.submittedAt);
  const focus = active && ((role === "designer" && isCurrent && m.status === "held") || (role === "company" && m.status === "submitted"));
  // Source file lock: the customer sees the original only after this milestone is paid.
  const locked = role === "company" && m.status !== "paid";
  const step = planFor(m);
  const type = THUMB[m.order] ?? "sketch";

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

      {/* @container: the file row and checklist follow the card's width (narrow column at 1024–1279 px) */}
      <Card className={cn("@container mb-4 min-w-0 p-4 sm:p-5", focus && "border-ink/35 shadow-soft")}>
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
          <MilestoneStatus status={m.status} returned={returned} auto={m.autoReleased} />
          {m.status === "paid" && m.paidAt && (
            <span className="font-mono text-[12px] text-muted">
              {dayMonth(m.paidAt)} dizaynerga o‘tdi{m.autoReleased ? ` · ${AUTO_RELEASE_HOURS} soatda javob bo‘lmadi` : ""}
            </span>
          )}
          {m.status === "submitted" && m.submittedAt && <span className="font-mono text-[12px] text-muted">{dayMonth(m.submittedAt)} topshirildi</span>}
          {m.status === "held" && !returned && <span className="text-[12.5px] text-muted">Pul platformada saqlanmoqda</span>}
        </div>

        {step && <Deliverables step={step} done={m.status === "paid"} marked={m.status === "submitted"} gradingLink={role === "designer" && m.status === "held"} />}

        {returned && (m.changeNote ?? m.note) && (
          <div className="mt-4 rounded-xl bg-rose-soft px-4 py-3 text-[13.5px] text-rose">
            <p className="label text-rose!">
              Buyurtmachi izohi{m.returnedAt ? ` · ${dayMonth(m.returnedAt)}` : ""}
            </p>
            <p className="mt-1 leading-relaxed">{m.changeNote ?? m.note}</p>
          </div>
        )}

        {delivered && locked && (
          <div className="mt-4 grid gap-3 border-t border-rule pt-4 @md:grid-cols-[170px_minmax(0,1fr)] @md:gap-4">
            <LockedPreview m={m} image={image} />
            <AutoCheck m={m} formats={step?.formats ?? []} returned={returned} />
          </div>
        )}

        {delivered && !locked && (
          <div className="mt-4 grid gap-3 border-t border-rule pt-4 @md:grid-cols-[150px_minmax(0,1fr)] @md:gap-4">
            {m.fileUrl ? (
              <StageThumb type={type} fileUrl={m.fileUrl} isImage={image} fileName={m.fileName} className="aspect-[4/3] w-full" />
            ) : (
              <StageThumb type={type} className="aspect-[4/3] w-full" />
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
              {role === "designer" && m.status !== "paid" && (
                <p className="text-[12px] text-muted">Buyurtmachi to‘lovgacha faylni faqat suv belgili, xira ko‘rinishda ko‘radi.</p>
              )}
              {returned && <p className="label">Oldingi versiya</p>}
              {m.note && <p className="text-[13.5px] leading-relaxed text-muted">«{m.note}»</p>}
              {m.sha256 && m.submittedAt && <Seal at={m.submittedAt} sha={m.sha256} />}
              {m.status === "paid" && (
                <p className="text-[12.5px] font-semibold text-ok">
                  {m.autoReleased ? "✓ Muddat o‘tgani uchun avtomatik to‘landi, asl fayl ochildi" : "✓ Buyurtmachi qabul qildi"}
                </p>
              )}
            </div>
          </div>
        )}

        {active && m.status === "submitted" && m.autoReleaseAt && <AutoReleaseCountdown at={m.autoReleaseAt} role={role} />}

        <Actions m={m} role={role} isCurrent={isCurrent} active={active} returned={returned} step={step} feePct={feePct} />
      </Card>
    </li>
  );
}

/** What this milestone must contain + expected formats. `marked`: the designer ticked every item when submitting. */
function Deliverables({ step, done, marked = false, gradingLink = false }: { step: PlanStep; done: boolean; marked?: boolean; gradingLink?: boolean }) {
  return (
    <div className="mt-4 rounded-xl border border-rule px-3.5 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label">Topshiriladi</p>
        <p className="font-mono text-[11px] text-muted">{step.formats.join(" · ")}</p>
      </div>
      <ul className="mt-2 grid gap-1.5 text-[13px] @md:grid-cols-2">
        {step.checklist.map((c) => (
          <li key={c} className="flex gap-2">
            <span aria-hidden className={done ? "text-ok" : marked ? "text-accent" : "text-muted"}>
              {done || marked ? "✓" : "○"}
            </span>
            <span className="min-w-0">{c}</span>
          </li>
        ))}
      </ul>
      {step.stage === "techpack" && gradingLink && (
        <Link href="/grading" className="mt-2.5 inline-block text-[12.5px] font-semibold text-accent underline-offset-4 hover:underline">
          Grading jadvalini tuzish →
        </Link>
      )}
    </div>
  );
}

/** Blurred, watermarked preview for images; a locked file card for everything else. */
function LockedPreview({ m, image }: { m: Milestone; image: boolean }) {
  if (image && m.fileUrl) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-rule" onContextMenu={(e) => e.preventDefault()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={m.fileUrl} alt="" draggable={false} className="absolute inset-0 h-full w-full scale-110 select-none object-cover blur-md" />
        <Watermark />
      </div>
    );
  }
  return (
    <div className="pattern-paper relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl border border-dashed border-rule p-3 text-center">
      <div className="grid justify-items-center gap-2">
        <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-ink font-mono text-[14px] text-sheet">
          ◆
        </span>
        <span className="rounded-md border border-rule bg-sheet px-2 py-1 font-mono text-[11px] font-semibold">.{fileExt(m.fileName) || "FAYL"}</span>
        <span className="label">To‘lovgacha qulflangan</span>
      </div>
    </div>
  );
}

function Watermark() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: "color-mix(in srgb, var(--sw-indigo) 24%, transparent)" }}>
      <div className="absolute left-1/2 top-1/2 grid w-[260%] -translate-x-1/2 -translate-y-1/2 rotate-[-28deg] gap-3.5">
        {Array.from({ length: 10 }, (_, i) => (
          <p
            key={i}
            className="whitespace-nowrap font-mono text-[9.5px] font-semibold tracking-[0.18em]"
            style={{ color: "var(--sw-cream)", opacity: 0.88, paddingLeft: i % 2 ? "5em" : 0 }}
          >
            {`${WM} · ${WM} · ${WM}`}
          </p>
        ))}
      </div>
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
        style={{ background: "var(--sw-indigo)", color: "var(--sw-cream)" }}
      >
        ◆ Qulflangan
      </span>
    </div>
  );
}

/** "Avtomatik tekshiruv": what the platform verified about the delivery, without revealing the file. */
function AutoCheck({ m, formats, returned }: { m: Milestone; formats: readonly string[]; returned: boolean }) {
  const ext = fileExt(m.fileName);
  const ok = formatMatches(m.fileName, formats);
  const row = "grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2";
  return (
    <div className="grid min-w-0 content-start gap-2.5">
      <p className="label text-accent!">Avtomatik tekshiruv{returned ? " · oldingi versiya" : ""}</p>
      <dl className="grid gap-1.5 text-[12.5px]">
        <div className={row}>
          <dt className="text-muted">Fayl</dt>
          <dd className="truncate font-mono font-semibold">{m.fileName ?? "—"}</dd>
        </div>
        <div className={row}>
          <dt className="text-muted">Format</dt>
          <dd className="font-mono">
            {ext || "—"}{" "}
            {formats.length > 0 &&
              (ok ? <span className="text-ok">✓ kutilgan format</span> : <span className="text-warn">! kutilgan: {formats.join(" · ")}</span>)}
          </dd>
        </div>
        <div className={row}>
          <dt className="text-muted">SHA-256</dt>
          <dd className="truncate font-mono" title={m.sha256}>
            {m.sha256 ? shortHash(m.sha256) : "—"}
          </dd>
        </div>
        <div className={row}>
          <dt className="text-muted">Topshirildi</dt>
          <dd className="font-mono">{m.submittedAt ? stamp(m.submittedAt) : "—"}</dd>
        </div>
      </dl>
      {m.note && <p className="text-[13px] leading-relaxed text-muted">«{m.note}»</p>}
      <p className="flex gap-2 rounded-lg bg-accent-soft px-3 py-2 text-[12.5px] text-accent">
        <span aria-hidden>◆</span>
        <span>Asl fayl bosqich to‘lovi tasdiqlangandan keyin ochiladi</span>
      </p>
    </div>
  );
}

function Actions({
  m,
  role,
  isCurrent,
  active,
  returned,
  step,
  feePct,
}: {
  m: Milestone;
  role: "designer" | "company";
  isCurrent: boolean;
  active: boolean;
  returned: boolean;
  step?: PlanStep;
  feePct?: number;
}) {
  if (!active || m.status === "paid") return null;
  const row = "mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-4";

  if (role === "designer") {
    const net = feePct === undefined ? m.amount : splitPayout(m.amount, feePct).net;
    const feeText = feePct === undefined ? "" : ` (komissiya ${feePct}% ushlangach)`;
    if (m.status === "submitted")
      return (
        <p className={cn(row, "text-[13px] text-muted")}>
          ● Buyurtmachi tekshirmoqda. Qabul qilinsa {som(net)} sizga o‘tadi{feeText}.
        </p>
      );
    if (!isCurrent) return <p className={cn(row, "text-[13px] text-muted")}>Oldingi bosqich qabul qilingach ochiladi.</p>;
    return (
      <div className={row}>
        <SubmitMilestoneModal
          milestoneId={m.id}
          title={m.title}
          amount={net}
          feePct={feePct}
          resubmit={returned}
          checklist={[...(step?.checklist ?? [])]}
          formats={[...(step?.formats ?? [])]}
        />
        <span className="text-[12.5px] text-muted">{returned ? "Izohni hisobga olib, yangi faylni yuklang" : "Fayl yuklanganda muhrlanadi"}</span>
      </div>
    );
  }

  if (m.status === "submitted") {
    return (
      <div className={cn(row, "justify-between")}>
        <p className="text-[12.5px] text-muted">Qabul qilsangiz, {som(m.amount)} escrow’dan dizaynerga o‘tadi va asl fayl ochiladi.</p>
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

/* ---------------- money ledger ---------------- */

const nf = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/[  ]/g, " ");

/**
 * Designer: gross / commission / net per milestone and "Qo‘lingizga tegadi".
 * Customer: only what they pay (no commission on their side).
 */
export function MoneyLedger({ role, money, reason }: { role: "designer" | "company"; money: ContractMoney; reason?: string }) {
  if (role === "company") {
    return (
      <dl className="mt-5 grid gap-1.5 border-t border-rule pt-4 text-[13px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="min-w-0 text-muted">Shartnoma summasi</dt>
          <dd className="flex-none font-mono text-[12.5px] [font-variant-numeric:tabular-nums]">{som(money.total.gross)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="min-w-0">
            <span className="text-muted">Xizmat haqi ({CUSTOMER_FEE_PCT}%)</span> <span className="text-[11.5px] text-muted">· buyurtmachidan komissiya olinmaydi</span>
          </dt>
          <dd className="flex-none font-mono text-[12.5px] font-semibold text-ok">{som(0)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-rule pt-2">
          <dt className="min-w-0 font-semibold">Siz to‘laysiz</dt>
          <dd className="flex-none font-mono text-[13px] font-semibold [font-variant-numeric:tabular-nums]">{som(money.total.gross)}</dd>
        </div>
      </dl>
    );
  }

  const cell = "py-2 text-right font-mono [font-variant-numeric:tabular-nums]";
  return (
    <div className="mt-5 border-t border-rule pt-4">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="label">Hisob-kitob · ANDOZA komissiyasi {money.pct}%</p>
        {reason && <p className="text-[12px] text-muted">{reason}</p>}
      </div>
      <table className="w-full text-[12.5px]">
        <caption className="sr-only">Har bosqich: summa, ANDOZA komissiyasi va qo‘lingizga tegadigan pul, so‘mda</caption>
        <thead>
          <tr>
            <th scope="col" className="label py-1.5 text-left font-normal">
              Bosqich
            </th>
            <th scope="col" className="label hidden py-1.5 text-right font-normal sm:table-cell">
              Summa
            </th>
            <th scope="col" className="label py-1.5 pl-2 text-right font-normal">
              Komissiya
            </th>
            <th scope="col" className="label py-1.5 pl-2 text-right font-normal">
              Sizga
            </th>
          </tr>
        </thead>
        <tbody>
          {money.rows.map((r) => {
            const paid = r.m.status === "paid";
            return (
              <tr key={r.m.id} className="border-t border-rule">
                <th scope="row" className="py-2 pr-2 text-left font-medium">
                  <span className="flex items-baseline gap-1.5">
                    <span aria-hidden className={cn("font-mono text-[11px]", paid ? "text-ok" : "text-muted")}>
                      {paid ? "✓" : String(r.m.order).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">{r.m.title}</span>
                  </span>
                  <span className="block pl-[18px] font-mono text-[11px] font-normal text-muted sm:hidden">{nf(r.gross)}</span>
                  <span className="sr-only">{paid ? " (to‘langan)" : " (escrow’da)"}</span>
                </th>
                <td className={cn(cell, "hidden sm:table-cell")}>{nf(r.gross)}</td>
                <td className={cn(cell, "pl-2 text-muted")}>−{nf(r.fee)}</td>
                <td className={cn(cell, "pl-2 font-semibold", paid && "text-ok")}>{nf(r.net)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-ink/30">
            <th scope="row" className="pt-2.5 text-left text-[13px] font-semibold">
              Jami
            </th>
            <td className={cn(cell, "hidden pt-2.5 sm:table-cell")}>{nf(money.total.gross)}</td>
            <td className={cn(cell, "pl-2 pt-2.5 text-muted")}>−{nf(money.total.fee)}</td>
            <td className={cn(cell, "pl-2 pt-2.5 text-[13.5px] font-semibold")}>{nf(money.total.net)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-2 text-[12px] leading-snug text-muted">
        Olindi {som(money.paid.net)}
        {money.held.net > 0 ? ` · qolgan bosqichlar qabul qilinsa, yana ${som(money.held.net)} sizga o‘tadi` : " · barcha bosqichlar to‘landi"}. Buyurtmachi komissiya
        to‘lamaydi, ANDOZA ulushi har bosqich puli sizga o‘tganda ushlanadi.
      </p>
    </div>
  );
}

/* ---------------- parties strip ---------------- */

export function Parties({ company, designer }: { company?: CompanyView; designer?: DesignerView }) {
  return (
    <div className="grid items-center gap-3 rounded-2xl border border-rule bg-sheet p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5 sm:p-5">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={company?.user.name ?? "?"} id={company?.user.id} hue={company?.user.hue} size={42} />
        <div className="min-w-0">
          <p className="label">Buyurtmachi</p>
          {company ? (
            <Link href={`/companies/view?slug=${company.user.slug}`} className="block truncate text-[15px] font-semibold underline-offset-4 hover:underline">
              {company.user.name}
            </Link>
          ) : (
            <p className="text-[15px] font-semibold">—</p>
          )}
        </div>
      </div>
      <div aria-hidden className="hidden items-center gap-2 sm:flex">
        <span className="seam w-10" />
        <span className="rounded-full border border-rule px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">NDA</span>
        <span className="seam w-10" />
      </div>
      <div className="flex min-w-0 items-center gap-3 sm:justify-end sm:text-right">
        <Avatar name={designer?.user.name ?? "?"} id={designer?.user.id} hue={designer?.user.hue} size={42} className="sm:order-last" />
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
  reviews,
  designerName,
}: {
  brief?: Brief;
  proposal?: Proposal;
  contract: Contract;
  milestones: Milestone[];
  reviews: Review[];
  designerName: string;
}): Ev[] {
  const ev: Ev[] = [];
  let seq = 0;
  // a package order (lib/actions/portfolio.ts orderPackage) has no public brief and no application
  const pkg = proposal ? /^«(.+?)» paketi/.exec(proposal.message)?.[1] : undefined;
  if (pkg && proposal) {
    ev.push({ at: proposal.createdAt, seq: seq++, title: `«${pkg}» paketi buyurtma qilindi`, detail: `${som(proposal.price)} · ${proposal.days} kun`, tone: "muted" });
  } else {
    if (brief) ev.push({ at: brief.createdAt, seq: seq++, title: "Buyurtma e’lon qilindi", detail: brief.aiFilled ? "AI bilan to‘ldirilgan" : undefined, tone: "muted" });
    if (proposal) ev.push({ at: proposal.createdAt, seq: seq++, title: `${designerName.split(" ")[0]} ariza yubordi`, detail: `${som(proposal.price)} · ${proposal.days} kun`, tone: "muted" });
  }
  ev.push({ at: contract.createdAt, seq: seq++, title: "Shartnoma tuzildi", detail: `NDA imzolandi · ${som(contract.total)} escrow’ga tushdi`, tone: "accent" });
  for (const m of milestones) {
    if (m.submittedAt)
      ev.push({ at: m.submittedAt, seq: seq++, title: `«${m.title}» topshirildi`, detail: m.sha256 ? `Muhr ${shortHash(m.sha256)}` : undefined, tone: "accent" });
    if (m.returnedAt) ev.push({ at: m.returnedAt, seq: seq++, title: `«${m.title}» qaytarildi`, detail: "Izoh bilan, pul escrow’da", tone: "rose" });
    if (m.paidAt)
      ev.push(
        m.autoReleased
          ? { at: m.paidAt, seq: seq++, title: `${som(m.amount)} avtomatik o‘tkazildi`, detail: `«${m.title}»: ${AUTO_RELEASE_HOURS} soatda javob bo‘lmadi`, tone: "ok" }
          : { at: m.paidAt, seq: seq++, title: `${som(m.amount)} o‘tkazildi`, detail: `«${m.title}» qabul qilindi`, tone: "ok" },
      );
  }
  if (contract.status === "completed") {
    const lastPaid = milestones.map((m) => m.paidAt ?? "").sort().pop();
    if (lastPaid) ev.push({ at: lastPaid, seq: seq++, title: "Shartnoma yakunlandi", detail: "Pasportga yozildi, jarayon kartasi portfolioga qo‘shildi", tone: "ok" });
  }
  for (const r of reviews)
    ev.push({
      at: r.createdAt,
      seq: seq++,
      title: r.author === "designer" ? "Dizayner buyurtmachini baholadi" : "Buyurtmachi sharh qoldirdi",
      detail: "★".repeat(r.rating),
      tone: "ok",
    });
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

export function CompletedBanner({
  total,
  skills,
  role,
  firstName,
  projectHref,
  payout,
}: {
  total: number;
  skills: Brief["skills"];
  role: "designer" | "company";
  firstName: string;
  projectHref?: string;
  /** designer only: what reached them after the ANDOZA commission */
  payout?: { net: number; fee: number; pct: number };
}) {
  return (
    <section className="rise grid gap-3 overflow-hidden rounded-3xl bg-ink p-6 text-sheet sm:p-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-70">Shartnoma yakunlandi</p>
      <p className="display text-[30px] leading-[1.05] sm:text-[40px]">{som(total)} to‘liq to‘landi</p>
      {role === "designer" && payout && (
        <p className="font-mono text-[13px] opacity-80">
          Qo‘lingizga {som(payout.net)} · ANDOZA komissiyasi {payout.pct}%: {som(payout.fee)}
        </p>
      )}
      <p className="max-w-xl text-[14.5px] opacity-80">
        {role === "designer"
          ? "Qabul qilingan ish Mahorat pasportingizga yozildi va portfoliongizda buyurtmachi tasdiqlagan jarayon kartasi bo‘lib turibdi."
          : `Ish ${firstName}ning portfoliosiga siz tasdiqlagan jarayon kartasi bo‘lib qo‘shildi. Barcha asl fayllar ochiq.`}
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
      {projectHref && (
        <div>
          <Link href={projectHref} className="mt-1 inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
            Jarayon kartasini ko‘rish →
          </Link>
        </div>
      )}
    </section>
  );
}

export function ReviewForm({ contractId, name, mode }: { contractId: string; name: string; mode: "company" | "designer" }) {
  const designerSide = mode === "designer";
  const id = `review-text-${mode}`;
  return (
    <Card className="p-5 sm:p-6">
      <p className="label text-accent!">{designerSide ? "Buyurtmachini baholang" : "Yakuniy qadam"}</p>
      <h2 className="display mt-2 text-[26px] leading-tight">{name} bilan ishlash qanday bo‘ldi?</h2>
      <p className="mt-1 text-[13.5px] text-muted">
        {designerSide
          ? "Baho buyurtmachi profilida chiqadi. Boshqa dizaynerlar kim o‘z vaqtida to‘lashini shundan biladi."
          : "Sharh dizayner profilida chiqadi va keyingi buyurtmalardagi moslik reytingiga ta’sir qiladi."}
      </p>
      <ActionForm action={designerSide ? reviewCustomer : leaveReview} className="mt-5 grid gap-4">
        <input type="hidden" name="contractId" value={contractId} />
        <StarInput idPrefix={`rate-${mode}-${contractId}`} legend={designerSide ? "To‘lov intizomi va buyurtma aniqligi" : "Baho"} />
        <Field label={designerSide ? "Izoh" : "Sharh"}>
          <textarea
            id={id}
            name="text"
            rows={4}
            required
            minLength={10}
            maxLength={1000}
            className={inputClass}
            placeholder={
              designerSide
                ? "Pul o‘z vaqtida tushdimi, buyurtma aniqmidi, izohlar tushunarli keldimi?"
                : "Sifat, muddat, muloqot. Boshqa buyurtmachilarga nima foydali?"
            }
          />
        </Field>
        <div>
          <SubmitButton>{designerSide ? "Bahoni yuborish" : "Sharhni yuborish"}</SubmitButton>
        </div>
      </ActionForm>
    </Card>
  );
}

export function ReviewCard({ review, authorName }: { review: Review; authorName: string }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label">{review.author === "designer" ? "Dizayner bahosi · to‘lov intizomi va buyurtma" : "Buyurtmachi sharhi"}</p>
        <span className="font-mono text-[11px] text-muted">{dateUz(review.createdAt)}</span>
      </div>
      <p className="mt-2 text-[22px] leading-none tracking-[0.08em] text-warn" aria-label={`${review.rating} yulduz`}>
        {"★".repeat(review.rating)}
        <span className="text-rule">{"★".repeat(5 - review.rating)}</span>
      </p>
      <blockquote className="display mt-3 text-[19px] italic leading-snug">«{review.text}»</blockquote>
      <p className="mt-2 text-[13px] text-muted">— {authorName}</p>
    </Card>
  );
}
