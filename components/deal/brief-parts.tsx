import Link from "next/link";
import type { Brief, BriefStatus, CompanyKind, DesignerProfile, Proposal, ProposalStatus, User } from "@/lib/types";
import type { CompanyTrust, CompanyView, DesignerView } from "@/lib/queries";
import type { MatchResult } from "@/lib/match";
import { COMPANY_KIND_LABEL, LEVEL_LABEL, SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import { cn, dateUz, daysLeft, som, somRange, somShort, timeAgo } from "@/lib/format";
import { sendProposal, inviteDesigner } from "@/lib/actions/deals";
import { IP_OWNER_LABEL, PROPOSAL_LIMIT } from "@/lib/rules";
import { Art } from "@/components/art/art";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Avatar, ButtonLink, Card, Chip, Empty, Field, Ring, inputClass } from "@/components/ui/primitives";
import { ChooseProposalModal } from "./modals";

// Sections of /briefs/view (rendered inside the client view). Role logic lives in the view.

const nf = (n: number) => n.toLocaleString("ru-RU").replace(/[  ]/g, " ");

/* ---------------- status chips ---------------- */

export function BriefStatusChip({ status }: { status: BriefStatus }) {
  if (status === "open") return <Chip tone="ok">● Ochiq</Chip>;
  if (status === "in_progress") return <Chip tone="accent">◐ Jarayonda</Chip>;
  return <Chip tone="outline">Yopilgan</Chip>;
}

export function ProposalStatusChip({ status }: { status: ProposalStatus }) {
  if (status === "accepted") return <Chip tone="ok">✓ Tanlandi</Chip>;
  if (status === "rejected") return <Chip tone="outline">Yopildi</Chip>;
  return <Chip tone="warn">● Ko‘rib chiqilmoqda</Chip>;
}

/* ---------------- hero ---------------- */

export function BriefHero({ brief, company, proposals }: { brief: Brief; company?: CompanyView; proposals: number }) {
  const left = daysLeft(brief.deadline);
  return (
    <section className="rise grid overflow-hidden rounded-3xl border border-rule bg-sheet md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <Art
        variant={brief.cover}
        seed={brief.id}
        label={brief.category}
        sub={`${brief.season} · ${nf(brief.quantity)} dona`}
        look={brief.season}
        className="h-44 sm:h-56 md:order-last md:h-auto md:min-h-[340px]"
      />
      <div className="grid content-start gap-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <BriefStatusChip status={brief.status} />
          {brief.aiFilled && <Chip tone="accent">✦ AI to‘ldirgan</Chip>}
          <span className="label ml-1">Brief · {brief.season}</span>
        </div>
        <h1 className="display text-[34px] leading-[1.04] sm:text-[46px]">{brief.title}</h1>
        {company && (
          <div className="flex items-center gap-3">
            <Avatar name={company.user.name} hue={company.user.hue} size={38} />
            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-semibold">{company.user.name}</p>
              <p className="truncate text-[12.5px] text-muted">
                {COMPANY_KIND_LABEL[company.profile.kind]} · {company.user.city}
              </p>
            </div>
          </div>
        )}
        {brief.aiFilled && brief.rawText && (
          <figure className="border-l-2 border-accent pl-4">
            <blockquote className="display text-[17px] italic leading-snug sm:text-[19px]">«{brief.rawText}»</blockquote>
            <figcaption className="mt-2 text-[12.5px] text-muted">Buyurtmachi shu jumlani yozdi, AI uni texnik topshiriqqa aylantirdi.</figcaption>
          </figure>
        )}
        <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-rule pt-4">
          <div className="min-w-0">
            <dt className="label">Byudjet</dt>
            <dd className="mt-1 truncate font-mono text-[13px] font-semibold">{somRange(brief.budgetFrom, brief.budgetTo).replace(" so‘m", "")}</dd>
          </div>
          <div className="min-w-0">
            <dt className="label">Muddat</dt>
            <dd className={cn("mt-1 truncate font-mono text-[13px] font-semibold", left <= 14 && left >= 0 && "text-rose")}>
              {left > 0 ? `${left} kun` : left === 0 ? "bugun" : "o‘tgan"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="label">Takliflar</dt>
            <dd className={cn("mt-1 font-mono text-[13px] font-semibold", proposals >= PROPOSAL_LIMIT && "text-rose")}>
              {Math.min(proposals, PROPOSAL_LIMIT)} / {PROPOSAL_LIMIT} o‘rin
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/* ---------------- facts ---------------- */

export function BriefFacts({ brief, compact = false, kind }: { brief: Brief; compact?: boolean; kind?: CompanyKind }) {
  const left = daysLeft(brief.deadline);
  const facts: Array<{ label: string; value: string; hint?: string; hot?: boolean }> = [
    { label: "Kategoriya", value: brief.category },
    { label: "Mavsum", value: brief.season },
    { label: "Mato", value: brief.fabric || "—" },
    { label: "Miqdor", value: `${nf(brief.quantity)} dona` },
    { label: "O‘lchamlar", value: brief.sizes.length ? brief.sizes.join(" · ") : "—" },
    {
      label: "Muddat",
      value: dateUz(brief.deadline),
      hint: left > 0 ? `${left} kun qoldi` : left === 0 ? "Bugun" : "Muddat o‘tgan",
      hot: left <= 14,
    },
    { label: "Byudjet", value: somRange(brief.budgetFrom, brief.budgetTo) },
    {
      label: "Namuna",
      value: brief.sampleBy === "partner" ? "ANDOZA hamkor sexi" : kind === "shaxsiy" ? "Buyurtmachining tikuvchisi" : "Buyurtmachi sexi",
    },
  ];
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="display text-[22px] leading-tight">Texnik topshiriq</h2>
        <span className="label">{brief.aiFilled ? "AI · tekshirilgan" : "Qo‘lda"}</span>
      </div>
      <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule", !compact && "sm:grid-cols-4")}>
        {facts.map((f) => (
          <div key={f.label} className="min-w-0 bg-sheet p-3.5">
            <dt className="label">{f.label}</dt>
            <dd className="mt-1.5 break-words font-mono text-[13px] font-medium leading-snug text-ink">{f.value}</dd>
            {f.hint && <p className={cn("mt-1 text-[12px]", f.hot ? "font-semibold text-rose" : "text-muted")}>{f.hint}</p>}
          </div>
        ))}
        <div className={cn("col-span-2 min-w-0 bg-sheet p-3.5", !compact && "sm:col-span-4")}>
          <dt className="label">Mualliflik huquqi</dt>
          <dd className="mt-1.5 text-[13.5px] font-medium leading-snug text-ink">
            <span aria-hidden className="mr-1.5 font-mono text-muted">©</span>
            {IP_OWNER_LABEL[brief.ipOwner ?? "buyurtmachi"]}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

/* ---------------- deliverables + skills ---------------- */

export function BriefScope({ brief, designer, compact = false }: { brief: Brief; designer?: DesignerProfile; compact?: boolean }) {
  const done = brief.status === "closed";
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="display text-[22px] leading-tight">Topshiriladigan ishlar</h2>
      <ul className={cn("mt-4 grid gap-2", !compact && "sm:grid-cols-2")}>
        {brief.deliverables.map((d, i) => (
          <li key={`${d}-${i}`} className="flex items-center gap-3 rounded-xl border border-rule px-3.5 py-3">
            <span
              aria-hidden
              className={cn(
                "grid h-[18px] w-[18px] flex-none place-items-center rounded-[5px] border-[1.5px] text-[11px] leading-none",
                done ? "border-ok bg-ok text-sheet" : "border-ink/50",
              )}
            >
              {done ? "✓" : ""}
            </span>
            <span className="min-w-0 text-[14px] font-medium">{d}</span>
            <span className="ml-auto font-mono text-[11px] text-muted">{String(i + 1).padStart(2, "0")}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 border-t border-rule pt-4">
        <div>
          <p className="label mb-2">Kerakli ko‘nikmalar</p>
          <div className="flex flex-wrap gap-1.5">
            {brief.skills.map((s) => {
              const verified = designer?.verifiedSkills.includes(s);
              const listed = designer?.skills.includes(s);
              return (
                <Chip key={s} tone={verified ? "ok" : designer && !listed ? "rose" : "outline"}>
                  {verified ? "✓ " : ""}
                  {SKILL_LABEL[s]}
                </Chip>
              );
            })}
          </div>
          {designer && <p className="mt-2 text-[12px] text-muted">Yashil: pasportingizda tasdiqlangan. Qizil: profilingizda yo‘q.</p>}
        </div>
        {brief.styles.length > 0 && (
          <div>
            <p className="label mb-2">Uslub</p>
            <div className="flex flex-wrap gap-1.5">
              {brief.styles.map((s) => (
                <Chip key={s}>{STYLE_LABEL[s]}</Chip>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

/* ---------------- designer: match card ---------------- */

const PARTS: Array<{ key: keyof MatchResult["parts"]; label: string; max: number }> = [
  { key: "skill", label: "Ko‘nikma", max: 40 },
  { key: "style", label: "Uslub", max: 25 },
  { key: "rating", label: "Reyting", max: 20 },
  { key: "experience", label: "Tajriba", max: 15 },
];

function verdict(score: number) {
  if (score >= 80) return "Juda mos";
  if (score >= 65) return "Yaxshi mos";
  if (score >= 50) return "Qisman mos";
  return "Kam mos";
}

export function MatchCard({ match }: { match: MatchResult }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <Ring value={match.score} size="lg" suffix="%" />
        <div className="min-w-0">
          <p className="label">Sizning mosligingiz</p>
          <p className="display mt-1 text-[26px] leading-tight">{verdict(match.score)}</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-3.5">
        {PARTS.map((p) => {
          const v = match.parts[p.key];
          return (
            <div key={p.key} className="grid gap-1.5">
              <div className="flex items-baseline justify-between text-[13px]">
                <dt className="font-medium">{p.label}</dt>
                <dd className="font-mono text-[12px] text-muted">
                  <b className="font-semibold text-ink">{v}</b> / {p.max}
                </dd>
              </div>
              <span className="block h-1.5 overflow-hidden rounded-full bg-rule" aria-hidden>
                <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((v / p.max) * 100)}%` }} />
              </span>
            </div>
          );
        })}
      </dl>
      <ul className="mt-5 grid gap-1.5 border-t border-rule pt-4 text-[13px]">
        {match.reasons.map((r) => {
          const miss = r.startsWith("Yetishmaydi");
          return (
            <li key={r} className={cn("flex gap-2", miss && "text-rose")}>
              <span aria-hidden className={miss ? "" : "text-ok"}>
                {miss ? "!" : "✓"}
              </span>
              <span>{r}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted">40% ko‘nikma · 25% uslub · 20% reyting · 15% tajriba</p>
    </Card>
  );
}

/* ---------------- designer: proposal form / own proposal ---------------- */

export function ProposalForm({ brief }: { brief: Brief }) {
  const mid = Math.round((brief.budgetFrom + brief.budgetTo) / 2 / 100_000) * 100_000;
  const left = Math.max(7, daysLeft(brief.deadline));
  const days = Math.min(21, left);
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="display text-[24px] leading-tight">Taklif yuborish</h2>
      <p className="mt-1 text-[13px] text-muted">
        Byudjet {somRange(brief.budgetFrom, brief.budgetTo)} · {dateUz(brief.deadline)} gacha
      </p>
      <ActionForm action={sendProposal} className="mt-5 grid gap-4">
        <input type="hidden" name="briefId" value={brief.id} />
        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-3">
          <Field label="Narx, so‘m">
            <input id="proposal-price" name="price" inputMode="numeric" autoComplete="off" required defaultValue={nf(mid)} className={cn(inputClass, "font-mono")} />
          </Field>
          <Field label="Muddat, kun">
            <input id="proposal-days" name="days" type="number" min={1} max={365} required defaultValue={days} className={cn(inputClass, "font-mono")} />
          </Field>
        </div>
        <Field label="Xabar" hint="Tajriba, yondashuv va birinchi qadamingiz. 2–3 jumla yetarli.">
          <textarea
            id="proposal-message"
            name="message"
            rows={4}
            required
            minLength={10}
            maxLength={1200}
            className={inputClass}
            placeholder="Masalan: shunga o‘xshash 4 ta loyiham bor, grading’ni DXF’da topshiraman…"
          />
        </Field>
        <SubmitButton size="lg" className="w-full">
          Taklif yuborish
        </SubmitButton>
        <p className="text-center text-[12px] text-muted">Tanlansangiz, summa escrow’ga tushadi va bosqichma-bosqich to‘lanadi.</p>
      </ActionForm>
    </Card>
  );
}

export function MyProposal({ proposal, contractId }: { proposal: Proposal; contractId?: string }) {
  return (
    <Card className={cn("p-5 sm:p-6", proposal.status === "accepted" && "border-ok/50")}>
      <div className="flex items-center justify-between gap-3">
        <p className="label">Sizning taklifingiz</p>
        <ProposalStatusChip status={proposal.status} />
      </div>
      <p className="display mt-3 text-[34px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">
        {som(proposal.price).replace(" so‘m", "")} <span className="font-sans text-[14px] font-medium text-muted">so‘m</span>
      </p>
      <p className="mt-2 font-mono text-[12px] text-muted">
        {proposal.days} kun · {timeAgo(proposal.createdAt)}
      </p>
      <blockquote className="mt-4 border-l-2 border-rule pl-3 text-[14px] leading-relaxed text-muted">{proposal.message}</blockquote>
      <div className="mt-5 border-t border-rule pt-4 text-[13.5px]">
        {proposal.status === "pending" && <p className="text-muted">Buyurtmachi takliflarni ko‘rib chiqmoqda. Javob bildirishnomada keladi.</p>}
        {proposal.status === "accepted" && contractId && (
          <div className="grid gap-3">
            <p>Siz tanlandingiz. Pul escrow’da, NDA imzolangan.</p>
            <ButtonLink href={`/contracts/view?id=${contractId}`} className="w-full">
              Ish maydoniga o‘tish →
            </ButtonLink>
          </div>
        )}
        {proposal.status === "rejected" && (
          <p className="text-muted">
            Bu safar boshqa dizayner tanlandi. Taklifingiz uchun rahmat.{" "}
            <Link href="/briefs" className="font-semibold text-accent underline-offset-4 hover:underline">
              Sizga mos brieflar →
            </Link>
          </p>
        )}
      </div>
    </Card>
  );
}

/* ---------------- owner: ranked proposals ---------------- */

export type RankedProposal = { proposal: Proposal; designer: DesignerView; match: MatchResult };

function budgetNote(price: number, brief: Brief) {
  if (price > brief.budgetTo) return { text: `byudjetdan ${somShort(price - brief.budgetTo)} yuqori`, cls: "text-warn" };
  if (price < brief.budgetFrom) return { text: "byudjetdan past", cls: "text-muted" };
  return { text: "✓ byudjet ichida", cls: "text-ok" };
}

export function ProposalRanking({
  brief,
  items,
  balance,
  contractId,
}: {
  brief: Brief;
  items: RankedProposal[];
  balance: number;
  contractId?: string;
}) {
  if (!items.length)
    return (
      <Empty title="Hali taklif yo‘q">Dizaynerlar briefni tasmada ko‘rmoqda. Pastdagi mos dizaynerlarni o‘zingiz taklif qilishingiz mumkin.</Empty>
    );
  const open = brief.status === "open";
  const pending = items.filter((x) => x.proposal.status === "pending").length;

  return (
    <ol className="grid gap-4">
      {items.map(({ proposal: p, designer: d, match: m }, i) => {
        const [a, b, c] = d.profile.covers;
        const budget = budgetNote(p.price, brief);
        const best = open && i === 0;
        const reason = m.reasons.find((r) => !r.startsWith("Yetishmaydi")) ?? m.reasons[0];
        return (
          <li
            key={p.id}
            className={cn(
              "rise overflow-hidden rounded-2xl border bg-sheet",
              best ? "border-ink/35 shadow-soft" : "border-rule",
              p.status === "rejected" && "opacity-70",
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="grid md:grid-cols-[220px_minmax(0,1fr)]">
              <div className="grid h-32 grid-cols-[1.4fr_1fr] grid-rows-2 gap-1 p-1 sm:h-40 md:h-full md:min-h-[230px]">
                <Art variant={a ?? "studio"} seed={`${p.designerId}-a`} className="row-span-2 rounded-xl" />
                <Art variant={b ?? "ikat"} seed={`${p.designerId}-b`} className="rounded-xl" />
                <Art variant={c ?? "pleat"} seed={`${p.designerId}-c`} className="rounded-xl" />
              </div>
              <div className="grid min-w-0 content-start gap-3.5 p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-muted">№{i + 1}</span>
                  {best && <Chip tone="rose">Eng mos</Chip>}
                  {p.status !== "pending" && <ProposalStatusChip status={p.status} />}
                  <span className="ml-auto font-mono text-[11px] text-muted">{timeAgo(p.createdAt)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Avatar name={d.user.name} hue={d.user.hue} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="display truncate text-[21px] leading-tight">{d.user.name}</p>
                    <p className="truncate text-[12.5px] text-muted">
                      {LEVEL_LABEL[d.profile.level]} · {d.user.city}
                      {d.rating > 0 && ` · ★ ${d.rating.toString().replace(".", ",")} (${d.reviewCount})`}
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
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-rule pt-3.5">
                  <ButtonLink href={`/designers/view?slug=${d.user.slug}`} variant="ghost">
                    Profil
                  </ButtonLink>
                  {open && p.status === "pending" ? (
                    <ChooseProposalModal
                      proposalId={p.id}
                      designerName={d.user.name}
                      designerHue={d.user.hue}
                      designerMeta={`${LEVEL_LABEL[d.profile.level]} · ${d.user.city}`}
                      score={m.score}
                      price={p.price}
                      days={p.days}
                      balance={balance}
                      others={pending - 1}
                      ipLabel={IP_OWNER_LABEL[brief.ipOwner ?? "buyurtmachi"]}
                    />
                  ) : p.status === "accepted" && contractId ? (
                    <ButtonLink href={`/contracts/view?id=${contractId}`}>Shartnoma →</ButtonLink>
                  ) : null}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- owner: AI recommendations ---------------- */

export function Recommendations({
  brief,
  items,
  invited,
}: {
  brief: Brief;
  items: Array<{ designer: DesignerView; match: MatchResult }>;
  invited: Set<string>;
}) {
  if (!items.length) return <p className="text-[14px] text-muted">Barcha mos dizaynerlar allaqachon taklif yuborgan.</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {items.map(({ designer: d, match: m }) => {
        const reason = m.reasons.find((r) => !r.startsWith("Yetishmaydi")) ?? m.reasons[0];
        return (
          <Card key={d.user.id} className="grid content-start gap-3.5 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={d.user.name} hue={d.user.hue} size={42} />
              <div className="min-w-0 flex-1">
                <Link href={`/designers/view?slug=${d.user.slug}`} className="display block truncate text-[19px] leading-tight underline-offset-4 hover:underline">
                  {d.user.name}
                </Link>
                <p className="truncate text-[12.5px] text-muted">{d.profile.title}</p>
              </div>
              <Ring value={m.score} size="sm" />
            </div>
            {reason && <p className="text-[13px] text-muted">{reason}</p>}
            <div className="flex items-center justify-between gap-2 border-t border-rule pt-3">
              <span className={cn("text-[12.5px]", d.profile.available ? "font-semibold text-ok" : "text-muted")}>
                {d.profile.available ? "● Buyurtma oladi" : "Band"}
              </span>
              {invited.has(d.user.id) ? (
                <Chip tone="ok">✓ Taklif qilingan</Chip>
              ) : (
                <ActionForm action={inviteDesigner}>
                  <input type="hidden" name="briefId" value={brief.id} />
                  <input type="hidden" name="designerId" value={d.user.id} />
                  <SubmitButton variant="soft" size="sm" pendingText="Yuborilmoqda…">
                    Taklif qilish
                  </SubmitButton>
                </ActionForm>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ---------------- side: owner summary / visitor note ---------------- */

export function OwnerSummary({
  brief,
  balance,
  proposals,
  best,
  contract,
}: {
  brief: Brief;
  balance: number;
  proposals: number;
  best?: { name: string; score: number };
  contract?: { id: string; designer: User; done: boolean };
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-ink p-5 text-sheet sm:p-6">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] opacity-70">
        {contract ? (contract.done ? "Shartnoma yakunlangan" : "Shartnoma tuzilgan") : "Tanlov holati"}
      </p>
      {contract ? (
        <>
          <p className="display mt-2 text-[26px] leading-tight">
            {contract.done ? `${contract.designer.name} bilan ish yakunlandi` : `${contract.designer.name} bilan ishlayapsiz`}
          </p>
          <Link href={`/contracts/view?id=${contract.id}`} className="mt-4 inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
            {contract.done ? "Shartnomani ko‘rish →" : "Ish maydoni →"}
          </Link>
        </>
      ) : (
        <>
          <p className="display mt-2 text-[30px] leading-none">
            {proposals} <span className="text-[18px] opacity-80">ta taklif</span>
          </p>
          {best && (
            <p className="mt-2 text-[13.5px] opacity-80">
              Eng mos: <b className="font-semibold opacity-100">{best.name}</b> · {best.score}%
            </p>
          )}
        </>
      )}
      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-sheet/15 pt-4">
        <div className="min-w-0">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] opacity-60">Balans (demo)</dt>
          <dd className="mt-1 truncate font-mono text-[13px] font-semibold">{som(balance)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] opacity-60">Byudjet</dt>
          <dd className="mt-1 truncate font-mono text-[13px] font-semibold">{somRange(brief.budgetFrom, brief.budgetTo)}</dd>
        </div>
      </dl>
      {!contract && brief.status === "open" && (
        <p className="mt-4 text-[12.5px] leading-relaxed opacity-70">Tanlaganingizda summa balansdan escrow’ga o‘tadi va 3 bosqichda, har biri qabul qilinganda to‘lanadi.</p>
      )}
    </section>
  );
}

export function VisitorNote({ company, proposals }: { company?: CompanyView; proposals: number }) {
  return (
    <Card className="p-5 sm:p-6">
      <p className="label">Faqat ko‘rish</p>
      <p className="display mt-2 text-[22px] leading-tight">Bu brief {company?.user.name ?? "boshqa buyurtmachi"}ga tegishli</p>
      <p className="mt-2 text-[13.5px] text-muted">Takliflar va tanlov faqat brief egasiga ko‘rinadi. Hozircha {proposals} ta taklif bor.</p>
    </Card>
  );
}

/* ---------------- proposal slots (cap) ---------------- */

/** "Takliflar: 3 / 5 o‘rin" with five slot marks. */
export function ProposalSlots({ count }: { count: number }) {
  const n = Math.min(count, PROPOSAL_LIMIT);
  const full = count >= PROPOSAL_LIMIT;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: PROPOSAL_LIMIT }, (_, i) => (
          <i key={i} className={cn("h-2 w-5 rounded-full", i < n ? (full ? "bg-rose" : "bg-accent") : "bg-rule")} />
        ))}
      </span>
      <span className={cn("font-mono text-[12px] font-semibold", full ? "text-rose" : "text-muted")}>
        Takliflar: {n} / {PROPOSAL_LIMIT} o‘rin
      </span>
    </div>
  );
}

/** Replaces the proposal form when the brief is full. */
export function ProposalsFull() {
  return (
    <Card className="p-5 sm:p-6">
      <ProposalSlots count={PROPOSAL_LIMIT} />
      <p className="display mt-3 text-[24px] leading-tight">Bu briefga {PROPOSAL_LIMIT} ta taklif yig‘ildi</p>
      <p className="mt-2 text-[13.5px] text-muted">
        Har bir briefga {PROPOSAL_LIMIT} tagacha taklif qabul qilinadi: buyurtmachi har birini ko‘rib chiqadi, dizaynerlar esa yuzlab raqib orasida yo‘qolib ketmaydi.
      </p>
      <Link href="/briefs" className="mt-4 inline-flex text-[13.5px] font-semibold text-accent underline-offset-4 hover:underline">
        Boshqa mos brieflar →
      </Link>
    </Card>
  );
}

/* ---------------- customer trust card ---------------- */

export function TrustCard({ company, trust, own = false }: { company: CompanyView; trust: CompanyTrust; own?: boolean }) {
  const fresh = trust.contracts === 0;
  const stats: Array<{ label: string; value: string; hint?: string; tone?: "ok" | "rose" }> = [
    { label: "Escrow’ga qo‘ygan", value: trust.escrowTotal ? somShort(trust.escrowTotal).replace(" so‘m", "") : "—", hint: trust.escrowTotal ? "so‘m, jami" : "hali shartnoma yo‘q" },
    { label: "To‘langan bosqich", value: String(trust.paidMilestones), hint: `${trust.completed} ta yakunlangan shartnoma` },
    {
      label: "O‘rtacha javob",
      value: trust.avgReviewHours === null ? "—" : trust.avgReviewHours < 1 ? "<1 soat" : `${trust.avgReviewHours} soat`,
      hint: "topshiriqdan qabulgacha",
    },
    {
      label: "To‘lov intizomi",
      value: trust.payOnTimePct === null ? "Yangi" : `${trust.payOnTimePct}%`,
      hint: trust.autoReleased ? `${trust.autoReleased} ta bosqich avtomatik to‘langan` : trust.payOnTimePct === null ? "tarix hali yo‘q" : "o‘zi qabul qilgan bosqichlar",
      tone: trust.payOnTimePct === null ? undefined : trust.payOnTimePct >= 90 ? "ok" : "rose",
    },
  ];
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label">{own ? "Sizning ishonch ko‘rsatkichingiz" : "Buyurtmachi ishonchi"}</p>
          <p className="display mt-1 truncate text-[21px] leading-tight">{company.user.name}</p>
          <p className="truncate text-[12.5px] text-muted">
            {COMPANY_KIND_LABEL[company.profile.kind]} · {company.user.city}
          </p>
        </div>
        <Avatar name={company.user.name} hue={company.user.hue} size={40} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
        {stats.map((x) => (
          <div key={x.label} className="min-w-0 bg-sheet p-3">
            <dt className="label">{x.label}</dt>
            <dd className={cn("display mt-1 text-[22px] leading-none [font-variant-numeric:lining-nums_tabular-nums]", x.tone === "ok" ? "text-ok" : x.tone === "rose" ? "text-rose" : "")}>
              {x.value}
            </dd>
            {x.hint && <p className="mt-1 text-[11.5px] leading-snug text-muted">{x.hint}</p>}
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px]">
          {trust.ratingCount ? (
            <>
              <span className="text-warn">★</span> <b className="font-semibold">{trust.rating.toString().replace(".", ",")}</b>{" "}
              <span className="text-muted">dizaynerlar bahosi ({trust.ratingCount})</span>
            </>
          ) : (
            <span className="text-muted">Dizaynerlar hali baholamagan</span>
          )}
        </p>
        <Link href={`/companies/view?slug=${company.user.slug}`} className="text-[13px] font-semibold text-accent underline-offset-4 hover:underline">
          Buyurtmachi profili →
        </Link>
      </div>
      {fresh && !own && (
        <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-[12px] text-muted">
          Yangi buyurtmachi. Xavotir olmang: tanlansangiz, pul ish boshlanishidan oldin escrow’ga tushadi.
        </p>
      )}
    </Card>
  );
}

