"use client";

import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { ApplicantStage, Brief, Proposal } from "@/lib/types";
import { APPLICANT_STAGES, APPLICANT_STAGE_LABEL, COMPARE_LIMIT, IP_OWNER_LABEL } from "@/lib/rules";
import { LEVEL_LABEL, SKILL_LABEL } from "@/lib/labels";
import { cn, som, timeAgo } from "@/lib/format";
import { rejectApplicant, saveOwnerNote, setApplicantStage } from "@/lib/actions/applicants";
import { Art } from "@/components/art/art";
import { ActionForm, SubmitButton, useActionPending } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Avatar, Button, ButtonLink, Chip, Empty, Field, Ring, inputClass } from "@/components/ui/primitives";
import { ChooseProposalModal } from "./modals";
import { planForBrief } from "./plan";
import {
  PICK_FORMULA,
  budgetNote,
  deadlineNote,
  recommendApplicant,
  skillChecks,
  stageOf,
  tabOf,
  type Applicant,
  type PipelineTab,
} from "./hiring";

// Customer's hiring pipeline on /briefs/view: stage filters, applicant cards with
// stage actions, private notes, "AI tavsiyasi" and a side-by-side compare view.
// "Tanlash" (escrow + contract) is the unchanged ChooseProposalModal.

const TABS: Array<{ key: PipelineTab; label: string }> = [
  { key: "hammasi", label: "Hammasi" },
  ...APPLICANT_STAGES.map((s) => ({ key: s as PipelineTab, label: APPLICANT_STAGE_LABEL[s] })),
  { key: "rad", label: "Rad etilgan" },
];

/** Stage buttons on a card: the label is the action, aria-pressed shows the current stage. */
const STAGE_ACTIONS: Array<{ stage: ApplicantStage; label: string }> = [
  { stage: "korildi", label: "Ko‘rildi" },
  { stage: "saralangan", label: "Saralash" },
  { stage: "intervyu", label: "Intervyuga" },
];

const comma = (n: number) => n.toString().replace(".", ",");

export function ApplicantPipeline({
  brief,
  items,
  balance,
  contractId,
}: {
  brief: Brief;
  items: Applicant[];
  balance: number;
  contractId?: string;
}) {
  const [tab, setTab] = useState<PipelineTab>("hammasi");
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  // cards opened in this tab stay visible here even after "open = seen" moves them to Ko‘rildi
  const [keep, setKeep] = useState<string[]>([]);
  const compareRef = useRef<HTMLDivElement>(null);

  if (!items.length)
    return <Empty title="Hali ariza yo‘q">Dizaynerlar buyurtmani tasmada ko‘rmoqda. Pastdagi mos dizaynerlarni o‘zingiz taklif qilishingiz mumkin.</Empty>;

  const open = brief.status === "open";
  const pendingCount = items.filter((x) => x.proposal.status === "pending").length;
  const pick = open ? recommendApplicant(items, brief) : undefined;
  const counts = new Map<PipelineTab, number>(TABS.map((t) => [t.key, 0]));
  counts.set("hammasi", items.length);
  for (const x of items) {
    const t = tabOf(x.proposal);
    if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const visible = tab === "hammasi" ? items : items.filter((x) => tabOf(x.proposal) === tab || keep.includes(x.proposal.id));
  // only applications that can still be chosen are comparable
  const chosen = open ? items.filter((x) => x.proposal.status === "pending" && picked.includes(x.proposal.id)) : [];
  const showCompare = comparing && chosen.length >= 2;

  const togglePick = (id: string) =>
    setPicked((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : xs.length >= COMPARE_LIMIT ? xs : [...xs, id]));
  const openCompare = () => {
    flushSync(() => setComparing(true));
    compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-w-0">
      {pick && (
        <div className="mb-4 flex gap-3 rounded-2xl border border-rule bg-sheet p-4">
          <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full bg-accent-soft text-[14px] text-accent">
            ✦
          </span>
          <div className="min-w-0 text-[13.5px]">
            <p>
              <span className="label mr-2 text-accent!">AI tavsiyasi</span>
              <b className="font-semibold">{pick.name}</b>
            </p>
            <p className="mt-1 leading-relaxed text-muted">{pick.text}</p>
            <p className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted">Formula: {PICK_FORMULA}</p>
          </div>
        </div>
      )}

      {showCompare && (
        <div ref={compareRef} className="mb-5 scroll-mt-24">
          <ComparePanel
            brief={brief}
            items={chosen}
            balance={balance}
            pendingCount={pendingCount}
            onRemove={(id) => setPicked((xs) => xs.filter((x) => x !== id))}
            onClose={() => setComparing(false)}
          />
        </div>
      )}

      <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        <div role="group" aria-label="Arizalarni bosqich bo‘yicha ko‘rsatish" className="flex w-max gap-2">
          {TABS.map((t) => {
            const on = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setTab(t.key);
                  setKeep([]);
                }}
                className={cn(
                  "inline-flex h-9 flex-none items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition",
                  on ? "bg-ink text-sheet" : "border border-rule bg-sheet text-ink hover:border-ink/40",
                )}
              >
                {t.key === "rad" && !open ? "Yopilgan" : t.label}
                <span className={cn("font-mono text-[11px]", on ? "opacity-70" : "text-muted")}>{counts.get(t.key) ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-rule px-5 py-8 text-center text-[13.5px] text-muted">
          «{TABS.find((t) => t.key === tab)?.label}» bosqichida ariza yo‘q.
        </p>
      ) : (
        <ol className="grid gap-4">
          {visible.map((a, i) => (
            <ApplicantCard
              key={a.proposal.id}
              a={a}
              n={i + 1}
              brief={brief}
              open={open}
              balance={balance}
              others={pendingCount - 1}
              contractId={contractId}
              recommended={pick?.proposalId === a.proposal.id}
              picked={picked.includes(a.proposal.id)}
              canPick={picked.length < COMPARE_LIMIT}
              onPick={() => togglePick(a.proposal.id)}
              onSeen={() => setKeep((xs) => (xs.includes(a.proposal.id) ? xs : [...xs, a.proposal.id]))}
            />
          ))}
        </ol>
      )}

      {chosen.length > 0 && (
        <div className="sticky bottom-[84px] z-30 mt-4 lg:bottom-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-ink/20 bg-sheet/95 p-3 shadow-soft backdrop-blur">
            <span className="flex flex-none -space-x-2" aria-hidden>
              {chosen.map((x) => (
                <Avatar key={x.proposal.id} name={x.designer.user.name} id={x.designer.user.id} hue={x.designer.user.hue} size={30} className="ring-2 ring-sheet" />
              ))}
            </span>
            <p className="min-w-0 flex-1 text-[13px]">
              <b className="font-semibold">
                {chosen.length} / {COMPARE_LIMIT}
              </b>{" "}
              <span className="text-muted">{chosen.length < 2 ? "belgilandi · solishtirish uchun yana bittasini belgilang" : "ariza solishtirishga tayyor"}</span>
            </p>
            <div className="flex flex-none gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setPicked([])}>
                Tozalash
              </Button>
              <Button type="button" size="sm" disabled={chosen.length < 2} onClick={openCompare}>
                Solishtirish
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- stage chip ---------------- */

export function ApplicantStageChip({ proposal, open }: { proposal: Proposal; open: boolean }) {
  if (proposal.status === "accepted") return <Chip tone="ok">✓ Tanlandi</Chip>;
  if (proposal.status === "rejected") return <Chip tone="outline">{open ? "Rad etilgan" : "Yopildi"}</Chip>;
  const s = stageOf(proposal);
  if (s === "yangi") return <Chip tone="accent">● Yangi</Chip>;
  if (s === "saralangan") return <Chip tone="ok">★ Saralangan</Chip>;
  if (s === "intervyu") return <Chip tone="warn">◆ Intervyu</Chip>;
  return <Chip tone="outline">Ko‘rildi</Chip>;
}

/* ---------------- applicant card ---------------- */

function ApplicantCard({
  a,
  n,
  brief,
  open,
  balance,
  others,
  contractId,
  recommended,
  picked,
  canPick,
  onPick,
  onSeen,
}: {
  a: Applicant;
  n: number;
  brief: Brief;
  open: boolean;
  balance: number;
  others: number;
  contractId?: string;
  recommended: boolean;
  picked: boolean;
  canPick: boolean;
  onPick: () => void;
  onSeen: () => void;
}) {
  const { proposal: p, designer: d, match: m } = a;
  const [expanded, setExpanded] = useState(false);
  const stage = stageOf(p);
  const pending = p.status === "pending";
  const rejected = p.status === "rejected";
  const budget = budgetNote(p.price, brief);
  const reason = m.reasons.find((r) => !r.startsWith("Yetishmaydi")) ?? m.reasons[0];
  const [c1, c2, c3] = d.profile.covers;
  const [p1, p2, p3] = a.projects;
  const detailsId = `applicant-${p.id}`;

  const toggleDetails = () => {
    const next = !expanded;
    setExpanded(next);
    // Opening a new application marks it as seen (silent, no toast).
    if (next && open && pending && stage === "yangi") {
      const fd = new FormData();
      fd.set("proposalId", p.id);
      fd.set("stage", "korildi");
      fd.set("silent", "1");
      onSeen();
      void setApplicantStage(null, fd);
    }
  };

  return (
    <li
      className={cn(
        "rise @container overflow-hidden rounded-2xl border bg-sheet",
        recommended ? "border-ink/35 shadow-soft" : picked ? "border-accent/60" : "border-rule",
        rejected && "opacity-70",
      )}
      style={{ animationDelay: `${(n - 1) * 60}ms` }}
    >
      {/* by the card's own width: at 1024–1279 px the order page puts it in a narrow column */}
      <div className="grid @lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="grid h-32 grid-cols-[1.4fr_1fr] grid-rows-2 gap-1 p-1 sm:h-40 @lg:h-full @lg:min-h-[230px]">
          <Art variant={p1?.cover ?? c1 ?? "studio"} seed={p1?.id ?? `${p.designerId}-a`} src={p1?.photo} className="row-span-2 rounded-xl" />
          <Art variant={p2?.cover ?? c2 ?? "ikat"} seed={p2?.id ?? `${p.designerId}-b`} src={p2?.photo} className="rounded-xl" />
          <Art variant={p3?.cover ?? c3 ?? "pleat"} seed={p3?.id ?? `${p.designerId}-c`} src={p3?.photo} className="rounded-xl" />
        </div>
        <div className="grid min-w-0 content-start gap-3.5 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-semibold text-muted">№{n}</span>
            <ApplicantStageChip proposal={p} open={open} />
            {recommended && <Chip tone="rose">✦ AI tavsiyasi</Chip>}
            <span className="ml-auto font-mono text-[11px] text-muted">{timeAgo(p.createdAt)}</span>
          </div>
          <div className="flex items-center gap-3">
            <Avatar name={d.user.name} id={d.user.id} hue={d.user.hue} size={44} />
            <div className="min-w-0 flex-1">
              <p className="display truncate text-[21px] leading-tight">{d.user.name}</p>
              <p className="truncate text-[12.5px] text-muted">
                {LEVEL_LABEL[d.profile.level]} · {d.user.city}
                {d.rating > 0 && ` · ★ ${comma(d.rating)} (${d.reviewCount})`}
              </p>
            </div>
            <Ring value={m.score} />
          </div>
          {reason && (
            <p className="flex gap-2 text-[13.5px]">
              <span aria-hidden className="text-ok">
                ✓
              </span>
              <span className="min-w-0">{reason}</span>
            </p>
          )}
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="display text-[26px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{som(p.price)}</span>
            <span className="font-mono text-[12.5px] text-muted">{p.days} kun</span>
            <span className={cn("font-mono text-[12px]", budget.cls)}>{budget.text}</span>
          </div>
          <blockquote className="border-l-2 border-rule pl-3 text-[14px] leading-relaxed text-muted">«{p.message}»</blockquote>

          {p.ownerNote && !expanded && (
            <p className="rounded-lg bg-paper px-3 py-2 text-[12.5px] text-muted">
              <span className="label mr-1.5">Eslatmangiz</span>
              {p.ownerNote}
            </p>
          )}

          {expanded && <ApplicantDetails id={detailsId} a={a} brief={brief} />}

          {open && (pending || rejected) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-3.5">
              {pending ? (
                <>
                  <StageControls proposalId={p.id} stage={stage} name={d.user.name} />
                  <RejectModal proposalId={p.id} name={d.user.name} />
                </>
              ) : (
                <>
                  <span className="text-[12.5px] text-muted">Ariza rad etilgan, dizaynerga xabar borgan.</span>
                  <ActionForm action={setApplicantStage}>
                    <input type="hidden" name="proposalId" value={p.id} />
                    <input type="hidden" name="stage" value={stage === "yangi" ? "korildi" : stage} />
                    <SubmitButton variant="ghost" size="sm" pendingText="Qaytarilmoqda…">
                      ↺ Qayta ko‘rish
                    </SubmitButton>
                  </ActionForm>
                </>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-3.5">
            {open && pending && (
              <button
                type="button"
                aria-pressed={picked}
                disabled={!picked && !canPick}
                title={!picked && !canPick ? `Ko‘pi bilan ${COMPARE_LIMIT} ta ariza solishtiriladi` : undefined}
                onClick={onPick}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-semibold transition disabled:opacity-50",
                  picked ? "border-accent bg-accent-soft text-accent" : "border-rule bg-sheet text-muted hover:border-ink/40 hover:text-ink",
                )}
              >
                <span aria-hidden className={cn("grid h-3.5 w-3.5 place-items-center rounded-[4px] border text-[9px] leading-none", picked ? "border-accent bg-accent text-on-accent" : "border-ink/40")}>
                  {picked ? "✓" : ""}
                </span>
                Solishtirish
              </button>
            )}
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={toggleDetails}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[12.5px] font-semibold text-accent underline-offset-4 hover:underline"
            >
              {expanded ? "Yig‘ish" : "Batafsil va eslatma"}
              <span aria-hidden className={cn("text-[10px] transition-transform", expanded && "rotate-180")}>
                ▼
              </span>
            </button>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <ButtonLink href={`/designers/view?slug=${d.user.slug}`} variant="ghost">
                Profil
              </ButtonLink>
              {open && pending ? (
                <ChooseProposalModal
                  proposalId={p.id}
                  designerId={d.user.id}
                  designerName={d.user.name}
                  designerHue={d.user.hue}
                  designerMeta={`${LEVEL_LABEL[d.profile.level]} · ${d.user.city}`}
                  score={m.score}
                  price={p.price}
                  days={p.days}
                  balance={balance}
                  others={others}
                  ipLabel={IP_OWNER_LABEL[brief.ipOwner ?? "buyurtmachi"]}
                  plan={planForBrief(brief)}
                />
              ) : p.status === "accepted" && contractId ? (
                <ButtonLink href={`/contracts/view?id=${contractId}`}>Shartnoma →</ButtonLink>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/** Ko‘rildi · Saralash · Intervyuga: one form, the pressed button is the current stage. */
function StageControls({ proposalId, stage, name }: { proposalId: string; stage: ApplicantStage; name: string }) {
  return (
    <ActionForm action={setApplicantStage}>
      <input type="hidden" name="proposalId" value={proposalId} />
      <StageButtons stage={stage} name={name} />
    </ActionForm>
  );
}

function StageButtons({ stage, name }: { stage: ApplicantStage; name: string }) {
  const pending = useActionPending();
  return (
    <div role="group" aria-label={`${name}: ariza bosqichi`} className="inline-flex rounded-full border border-rule bg-paper p-0.5">
      {STAGE_ACTIONS.map((s) => {
        const on = stage === s.stage;
        return (
          <button
            key={s.stage}
            type="submit"
            name="stage"
            value={s.stage}
            aria-pressed={on}
            disabled={pending}
            className={cn(
              "h-7 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition disabled:opacity-60",
              on ? "bg-ink text-sheet" : "text-muted hover:text-ink",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

function RejectModal({ proposalId, name }: { proposalId: string; name: string }) {
  return (
    <Modal
      title="Arizani rad etish"
      description={`${name} bildirishnoma oladi. Fikringiz o‘zgarsa, «Rad etilgan» bo‘limidan qaytarishingiz mumkin.`}
      trigger={(open) => (
        <Button type="button" variant="ghost" size="sm" onClick={open} className="text-rose">
          Rad etish
        </Button>
      )}
    >
      <RejectBody proposalId={proposalId} />
    </Modal>
  );
}

function RejectBody({ proposalId }: { proposalId: string }) {
  const close = useCloseModal();
  const id = `reject-note-${proposalId}`;
  return (
    <ActionForm action={rejectApplicant} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="proposalId" value={proposalId} />
      <Field label="Dizaynerga qisqa izoh (ixtiyoriy)" hint="Masalan: narx byudjetdan yuqori yoki muddat to‘g‘ri kelmaydi.">
        <textarea id={id} name="note" rows={3} maxLength={200} className={inputClass} placeholder="Bu safar boshqa yo‘nalishdagi tajriba kerak edi" />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={close}>
          Bekor qilish
        </Button>
        <SubmitButton variant="danger" pendingText="Yuborilmoqda…">
          Rad etish
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

/** Expanded part of a card: full match reasons, skills, deadline and the private note. */
function ApplicantDetails({ id, a, brief }: { id: string; a: Applicant; brief: Brief }) {
  const { proposal: p, designer: d, match: m } = a;
  const deadline = deadlineNote(p.days, brief);
  const noteId = `owner-note-${p.id}`;
  return (
    <div id={id} className="grid gap-4 rounded-xl border border-rule p-3.5 sm:p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="label mb-2">Nega mos</p>
          <ul className="grid gap-1.5 text-[13px]">
            {m.reasons.map((r) => {
              const miss = r.startsWith("Yetishmaydi");
              return (
                <li key={r} className={cn("flex gap-2", miss && "text-rose")}>
                  <span aria-hidden className={miss ? "" : "text-ok"}>
                    {miss ? "!" : "✓"}
                  </span>
                  <span className="min-w-0">{r}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="grid min-w-0 content-start gap-3">
          <div>
            <p className="label mb-2">Kerakli ko‘nikmalar</p>
            <SkillList brief={brief} a={a} />
          </div>
          <dl className="grid gap-1 text-[12.5px]">
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-muted">Muddat:</dt>
              <dd className={deadline.cls}>
                {p.days} kun · {deadline.text}
              </dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-muted">Muddatida topshirish:</dt>
              <dd className="font-semibold">{d.profile.onTime}%</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-muted">Yakunlangan ishlar:</dt>
              <dd className="font-semibold">{a.finished} ta</dd>
            </div>
          </dl>
        </div>
      </div>
      <ActionForm action={saveOwnerNote} className="grid gap-2 border-t border-rule pt-3.5">
        <input type="hidden" name="proposalId" value={p.id} />
        <Field label="Shaxsiy eslatma · faqat siz ko‘rasiz">
          <textarea
            id={noteId}
            name="note"
            rows={2}
            maxLength={500}
            defaultValue={p.ownerNote ?? ""}
            className={inputClass}
            placeholder="Masalan: Gerber fayllari kerakligini so‘rash, portfoliodagi 2-loyiha yoqdi"
          />
        </Field>
        <div className="flex justify-end">
          <SubmitButton variant="soft" size="sm" pendingText="Saqlanmoqda…">
            Eslatmani saqlash
          </SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}

function SkillList({ brief, a }: { brief: Brief; a: Applicant }) {
  const checks = skillChecks(brief, a.designer);
  if (!checks.length) return <p className="text-[12.5px] text-muted">Buyurtmada ko‘nikma ko‘rsatilmagan</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {checks.map((c) => (
        <li key={c.skill}>
          <Chip tone={c.state === "verified" ? "ok" : c.state === "missing" ? "rose" : "outline"}>
            <span aria-hidden>{c.state === "verified" ? "✓" : c.state === "missing" ? "✕" : "○"}</span>
            {SKILL_LABEL[c.skill]}
            <span className="sr-only">{c.state === "verified" ? " (tasdiqlangan)" : c.state === "missing" ? " (yo‘q)" : " (profilda bor, tasdiqlanmagan)"}</span>
          </Chip>
        </li>
      ))}
    </ul>
  );
}

/* ---------------- compare view ---------------- */

type CompareRow = { label: string; cell: (a: Applicant) => ReactNode };

/** Index of the best value per numeric row (ties: all), so the strongest cell is highlighted. */
function bestOf(items: Applicant[], value: (a: Applicant) => number, lowerIsBetter = false): Set<string> {
  const vals = items.map(value);
  const target = lowerIsBetter ? Math.min(...vals) : Math.max(...vals);
  if (vals.every((v) => v === target)) return new Set();
  return new Set(items.filter((_, i) => vals[i] === target).map((x) => x.proposal.id));
}

function Best({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className={cn(on && "font-semibold text-ok")}>
      {children}
      {on && (
        <>
          {" "}
          <span aria-hidden>▲</span>
          <span className="sr-only">(eng yaxshi)</span>
        </>
      )}
    </span>
  );
}

function ComparePanel({
  brief,
  items,
  balance,
  pendingCount,
  onRemove,
  onClose,
}: {
  brief: Brief;
  items: Applicant[];
  balance: number;
  pendingCount: number;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const bestMatch = bestOf(items, (a) => a.match.score);
  // cheapest among those inside the budget (over-budget prices never "win")
  const inside = items.filter((a) => a.proposal.price <= brief.budgetTo);
  const bestPrice = inside.length ? bestOf(inside, (a) => a.proposal.price, true) : new Set<string>();
  const bestDays = bestOf(items, (a) => a.proposal.days, true);
  const bestRating = bestOf(items, (a) => (a.designer.reviewCount ? a.designer.rating : 0));
  const bestOnTime = bestOf(items, (a) => a.designer.profile.onTime);
  const bestFinished = bestOf(items, (a) => a.finished);
  const bestSkills = bestOf(items, (a) => skillChecks(brief, a.designer).filter((c) => c.state === "verified").length);

  const rows: CompareRow[] = [
    {
      label: "Moslik",
      cell: (a) => (
        <span className="flex items-center gap-2">
          <Ring value={a.match.score} size="sm" />
          <Best on={bestMatch.has(a.proposal.id)}>{a.match.score}%</Best>
        </span>
      ),
    },
    {
      label: "Narx",
      cell: (a) => {
        const b = budgetNote(a.proposal.price, brief);
        return (
          <span className="grid gap-0.5">
            <span className="font-mono text-[13px]">
              <Best on={bestPrice.has(a.proposal.id)}>{som(a.proposal.price)}</Best>
            </span>
            <span className={cn("font-mono text-[11.5px]", b.cls)}>{b.text}</span>
          </span>
        );
      },
    },
    {
      label: "Muddat",
      cell: (a) => {
        const dl = deadlineNote(a.proposal.days, brief);
        return (
          <span className="grid gap-0.5">
            <span className="font-mono text-[13px]">
              <Best on={bestDays.has(a.proposal.id)}>{a.proposal.days} kun</Best>
            </span>
            <span className={cn("text-[11.5px]", dl.cls)}>{dl.text}</span>
          </span>
        );
      },
    },
    {
      label: "Reyting",
      cell: (a) =>
        a.designer.reviewCount ? (
          <Best on={bestRating.has(a.proposal.id)}>
            <span className="text-warn">★</span> {comma(a.designer.rating)} · {a.designer.reviewCount} sharh
          </Best>
        ) : (
          <span className="text-muted">Sharh hali yo‘q</span>
        ),
    },
    { label: "Muddatida", cell: (a) => <Best on={bestOnTime.has(a.proposal.id)}>{a.designer.profile.onTime}% bosqich</Best> },
    {
      label: "Ko‘nikmalar",
      cell: (a) => (
        <span className="grid gap-1.5">
          <SkillList brief={brief} a={a} />
          {bestSkills.has(a.proposal.id) && (
            <span className="text-[11.5px] font-semibold text-ok">
              ▲ eng ko‘p tasdiqlangan<span className="sr-only"> (eng yaxshi)</span>
            </span>
          )}
        </span>
      ),
    },
    { label: "Yakunlangan", cell: (a) => <Best on={bestFinished.has(a.proposal.id)}>{a.finished} ta shartnoma</Best> },
    {
      label: "Portfolio",
      cell: (a) =>
        a.projects.length ? (
          <span className="grid grid-cols-3 gap-1">
            {a.projects.slice(0, 3).map((pr) => (
              <Art key={pr.id} variant={pr.cover} seed={pr.id} src={pr.photo} className="aspect-square rounded-lg" />
            ))}
          </span>
        ) : (
          <span className="text-[12.5px] text-muted">Hali jarayon kartasi yo‘q</span>
        ),
    },
  ];

  const choose = (a: Applicant) => (
    <ChooseProposalModal
      proposalId={a.proposal.id}
      designerId={a.designer.user.id}
      designerName={a.designer.user.name}
      designerHue={a.designer.user.hue}
      designerMeta={`${LEVEL_LABEL[a.designer.profile.level]} · ${a.designer.user.city}`}
      score={a.match.score}
      price={a.proposal.price}
      days={a.proposal.days}
      balance={balance}
      others={pendingCount - 1}
      ipLabel={IP_OWNER_LABEL[brief.ipOwner ?? "buyurtmachi"]}
      plan={planForBrief(brief)}
    />
  );

  const head = (a: Applicant) => (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar name={a.designer.user.name} id={a.designer.user.id} hue={a.designer.user.hue} size={34} />
      <span className="min-w-0 flex-1">
        <span className="display block truncate text-[17px] leading-tight">{a.designer.user.name}</span>
        <span className="block truncate text-[12px] font-normal text-muted">{LEVEL_LABEL[a.designer.profile.level]}</span>
      </span>
      <button
        type="button"
        onClick={() => onRemove(a.proposal.id)}
        aria-label={`${a.designer.user.name}ni solishtirishdan olib tashlash`}
        className="grid h-7 w-7 flex-none place-items-center rounded-full border border-rule text-[14px] text-muted hover:text-ink"
      >
        ×
      </button>
    </span>
  );

  return (
    <section aria-labelledby="compare-title" className="@container rounded-2xl border border-ink/25 bg-sheet p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="compare-title" className="display text-[22px] leading-tight">
          Solishtirish · {items.length} ta ariza
        </h3>
        <Button type="button" variant="plain" size="sm" onClick={onClose}>
          Yopish
        </Button>
      </div>

      {/* wide column: table (container query, the main column is narrow next to the sidebar) */}
      <div className="hidden @xl:block">
        <table className="w-full table-fixed border-collapse text-[13px]">
          <caption className="sr-only">Tanlangan arizalar yonma-yon: moslik, narx, muddat, reyting, ko‘nikmalar va portfolio</caption>
          <colgroup>
            <col className="w-[112px]" />
            {items.map((a) => (
              <col key={a.proposal.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="p-2 text-left align-bottom">
                <span className="sr-only">Ko‘rsatkich</span>
              </th>
              {items.map((a) => (
                <th key={a.proposal.id} scope="col" className="p-2 pb-3 text-left align-bottom font-normal">
                  {head(a)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-rule">
                <th scope="row" className="label p-2 py-3 text-left align-top font-normal">
                  {r.label}
                </th>
                {items.map((a) => (
                  <td key={a.proposal.id} className="min-w-0 p-2 py-3 align-top">
                    {r.cell(a)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-rule">
              <th scope="row" className="p-2 pt-3">
                <span className="sr-only">Tanlash</span>
              </th>
              {items.map((a) => (
                <td key={a.proposal.id} className="p-2 pt-3">
                  {choose(a)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* narrow: stacked */}
      <ol className="grid gap-3 @xl:hidden">
        {items.map((a) => (
          <li key={a.proposal.id} className="rounded-xl border border-rule p-3.5">
            {head(a)}
            <dl className="mt-3 grid gap-2.5">
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-2 text-[13px]">
                  <dt className="label pt-0.5">{r.label}</dt>
                  <dd className="min-w-0">{r.cell(a)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex justify-end border-t border-rule pt-3">{choose(a)}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
