"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { getCompany, getDesigner, milestonesOf } from "@/lib/queries";
import { isImage } from "@/lib/uploads";
import { dateUz } from "@/lib/format";
import { contractFeeReason, contractMoney } from "@/lib/earnings";
import { Card, Chip } from "@/components/ui/primitives";
import { NotFoundView } from "@/components/ui/page-states";
import { AUTO_RELEASE_HOURS, IP_OWNER_LABEL, isAboutCompany, isAboutDesigner } from "@/lib/rules";
import { currentMilestone, previewable } from "@/components/deal/plan";
import { MeasuringTape } from "@/components/deal/visuals";
import {
  CompletedBanner,
  EventTimeline,
  MilestoneItem,
  MoneyLedger,
  Parties,
  ReviewCard,
  ReviewForm,
  buildEvents,
} from "@/components/deal/contract-parts";
import { pageTitle } from "@/lib/env";

export function ContractView() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const user = useUser();
  const db = useDB();
  // 72-hour rule: pay overdue submitted milestones (effect on mount + every tick, never in render)
  const contract = db.contracts.find((c) => c.id === id);
  // Only the two parties may open the workspace.
  if (!contract || (contract.designerId !== user.id && contract.companyId !== user.id))
    return <NotFoundView title="Shartnoma topilmadi" text="Shartnomani faqat uning ikki tomoni ko‘ra oladi." href="/contracts" cta="Shartnomalarga" />;

  const role = contract.designerId === user.id ? "designer" : "company";
  const brief = db.briefs.find((b) => b.id === contract.briefId);
  const proposal = db.proposals.find((p) => p.id === contract.proposalId);
  const designer = getDesigner(contract.designerId, db);
  const company = getCompany(contract.companyId, db);
  const milestones = milestonesOf(contract.id, db);
  // two-sided reviews: the customer about the designer, the designer about the customer
  const companyReview = db.reviews.find((r) => r.contractId === contract.id && isAboutDesigner(r));
  const designerReview = db.reviews.find((r) => r.contractId === contract.id && isAboutCompany(r));
  const active = contract.status === "active";
  const current = currentMilestone(milestones);
  const designerName = designer?.user.name ?? "Dizayner";
  const firstName = designerName.split(" ")[0] ?? designerName;
  const customerName = company?.user.name ?? "Buyurtmachi";
  const reviews = [companyReview, designerReview].filter((r): r is NonNullable<typeof r> => Boolean(r));
  const events = buildEvents({ brief, proposal, contract, milestones, reviews, designerName });
  // money after commission (designer) / what the customer pays (0% fee)
  const money = contractMoney(contract, milestones, db);
  // the client-verified process card created on completion
  const project = !active && brief ? db.projects.find((p) => p.designerId === contract.designerId && p.title === brief.title && p.client === company?.user.name) : undefined;

  return (
    <div className="rise">
      <title>{pageTitle(`Shartnoma: ${brief?.title ?? "ANDOZA"}`)}</title>
      <Link href="/contracts" className="label mb-4 inline-flex items-center gap-1.5 hover:text-ink">
        ← Shartnomalar
      </Link>

      <header className="mb-6 grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <p className="label text-accent!">Shartnoma № {contract.id.replace(/^ct_/, "").toUpperCase()}</p>
            <h1 className="display mt-2 text-[32px] leading-[1.05] sm:text-[44px]">{brief?.title ?? "Shartnoma"}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {contract.ndaSigned && <Chip tone="ok">NDA ✓</Chip>}
              {active ? <Chip tone="accent">● Faol</Chip> : <Chip tone="ink">✓ Yakunlangan</Chip>}
              <Chip tone="outline">Boshlangan {dateUz(contract.createdAt)}</Chip>
              {brief && (
                <Link href={`/briefs/view?id=${brief.id}`} className="ml-1 text-[13px] font-semibold text-accent underline-offset-4 hover:underline">
                  Buyurtmani ko‘rish →
                </Link>
              )}
            </div>
            <p className="mt-3 text-[13px] text-muted">
              <span aria-hidden className="mr-1 font-mono">©</span>
              <b className="font-semibold text-ink">Mualliflik huquqi:</b> {IP_OWNER_LABEL[brief?.ipOwner ?? "buyurtmachi"]}
            </p>
          </div>
        </div>
        <Parties company={company} designer={designer} />
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="grid min-w-0 gap-6">
          <Card className="p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="display text-[24px] leading-tight">Bosqichli to‘lov</h2>
              <span className="label">Escrow · 30 / 40 / 30</span>
            </div>
            <MeasuringTape milestones={milestones} total={contract.total} />
            <p className="mt-1 text-[13px] text-muted">
              {active
                ? role === "designer"
                  ? "Pul buyurtmachidan olingan va platformada turibdi. Har bir bosqich qabul qilinganda o‘sha qism sizga o‘tadi."
                  : "Pul balansingizdan olingan va platformada turibdi. Bosqichni qabul qilmaguningizcha dizaynerga o‘tmaydi."
                : "Barcha bosqichlar qabul qilindi va to‘landi."}
            </p>
            <MoneyLedger role={role} money={money} reason={role === "designer" ? contractFeeReason(contract, db) : undefined} />
          </Card>

          {!active && (
            <CompletedBanner
              total={contract.total}
              skills={brief?.skills ?? []}
              role={role}
              firstName={firstName}
              projectHref={project ? `/portfolio/view?id=${project.id}` : undefined}
              payout={{ net: money.total.net, fee: money.total.fee, pct: money.pct }}
            />
          )}

          <section>
            <div className="mb-3.5 flex items-baseline justify-between gap-3">
              <h2 className="display text-[24px] leading-tight">Bosqichlar</h2>
              <span className="label">
                {milestones.filter((m) => m.status === "paid").length} / {milestones.length} qabul qilindi
              </span>
            </div>
            <ol>
              {milestones.map((m, i) => (
                <MilestoneItem
                  key={m.id}
                  m={m}
                  role={role}
                  isCurrent={current?.id === m.id}
                  last={i === milestones.length - 1}
                  active={active}
                  image={previewable(m, isImage(undefined, m.fileName))}
                  feePct={role === "designer" ? money.pct : undefined}
                />
              ))}
            </ol>
          </section>

          {!active && role === "company" && !companyReview && <ReviewForm contractId={contract.id} name={firstName} mode="company" />}
          {!active && role === "designer" && !designerReview && <ReviewForm contractId={contract.id} name={customerName} mode="designer" />}
          {companyReview && <ReviewCard review={companyReview} authorName={customerName} />}
          {designerReview && <ReviewCard review={designerReview} authorName={designerName} />}
        </div>

        <aside className="grid gap-5">
          <EventTimeline events={events} />
          <Card className="p-5">
            <h2 className="display text-[20px] leading-tight">Qanday himoyalangan</h2>
            <ul className="mt-3 grid gap-3 text-[13px]">
              <li>
                <b className="font-semibold">Pul escrow’da.</b> <span className="text-muted">Buyurtmachi pulni oldindan qo‘yadi, dizayner pul borligini ko‘rib ishni boshlaydi.</span>
              </li>
              <li>
                <b className="font-semibold">Har fayl muhrlanadi.</b> <span className="text-muted">SHA-256 va vaqt mualliflikni isbotlaydi.</span>
              </li>
              <li>
                <b className="font-semibold">Asl fayl to‘lovgacha qulflangan.</b>{" "}
                <span className="text-muted">Buyurtmachi suv belgili ko‘rinishni va avtomatik tekshiruvni ko‘radi, asl fayl to‘lovdan keyin ochiladi.</span>
              </li>
              <li>
                <b className="font-semibold">{AUTO_RELEASE_HOURS} soat qoidasi.</b>{" "}
                <span className="text-muted">Topshirilgan bosqich qabul qilinmasa yoki qaytarilmasa, pul dizaynerga avtomatik o‘tadi.</span>
              </li>
              <li>
                <b className="font-semibold">Qaytarish izoh bilan.</b> <span className="text-muted">Qaytarilgan bosqich puli escrow’da qoladi.</span>
              </li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
