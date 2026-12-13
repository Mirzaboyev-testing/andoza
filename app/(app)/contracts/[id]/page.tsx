import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readDB } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getCompany, getDesigner, milestonesOf } from "@/lib/queries";
import { isImage } from "@/lib/uploads";
import { dateUz } from "@/lib/format";
import { Card, Chip } from "@/components/ui/primitives";
import { currentMilestone } from "@/components/deal/plan";
import { MeasuringTape } from "@/components/deal/visuals";
import {
  CompletedBanner,
  EventTimeline,
  MilestoneItem,
  Parties,
  ReviewCard,
  ReviewForm,
  buildEvents,
} from "@/components/deal/contract-parts";

export async function generateMetadata(props: PageProps<"/contracts/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const db = readDB();
  const c = db.contracts.find((x) => x.id === id);
  const brief = c && db.briefs.find((b) => b.id === c.briefId);
  return { title: brief ? `Shartnoma: ${brief.title}` : "Shartnoma" };
}

export default async function ContractPage(props: PageProps<"/contracts/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();
  const db = readDB();
  const contract = db.contracts.find((c) => c.id === id);
  // Only the two parties may open the workspace.
  if (!contract || (contract.designerId !== user.id && contract.companyId !== user.id)) notFound();

  const role = contract.designerId === user.id ? "designer" : "company";
  const brief = db.briefs.find((b) => b.id === contract.briefId);
  const proposal = db.proposals.find((p) => p.id === contract.proposalId);
  const designer = getDesigner(contract.designerId, db);
  const company = getCompany(contract.companyId, db);
  const milestones = milestonesOf(contract.id, db);
  const review = db.reviews.find((r) => r.contractId === contract.id);
  const active = contract.status === "active";
  const current = currentMilestone(milestones);
  const designerName = designer?.user.name ?? "Dizayner";
  const firstName = designerName.split(" ")[0] ?? designerName;
  const events = buildEvents({ brief, proposal, contract, milestones, review, designerName });

  return (
    <div className="rise">
      <Link href="/contracts" className="label mb-4 inline-flex items-center gap-1.5 hover:text-ink">
        ← Shartnomalar
      </Link>

      <header className="mb-6 grid gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <p className="label text-accent!">Shartnoma · {contract.id}</p>
            <h1 className="display mt-2 text-[32px] leading-[1.05] sm:text-[44px]">{brief?.title ?? "Shartnoma"}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {contract.ndaSigned && <Chip tone="ok">NDA ✓</Chip>}
              {active ? <Chip tone="accent">● Faol</Chip> : <Chip tone="ink">✓ Yakunlangan</Chip>}
              <Chip tone="outline">Boshlangan {dateUz(contract.createdAt)}</Chip>
              {brief && (
                <Link href={`/briefs/${brief.id}`} className="ml-1 text-[13px] font-semibold text-accent underline-offset-4 hover:underline">
                  Briefni ko‘rish →
                </Link>
              )}
            </div>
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
          </Card>

          {!active && <CompletedBanner total={contract.total} skills={brief?.skills ?? []} role={role} firstName={firstName} />}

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
                  image={isImage(undefined, m.fileName)}
                />
              ))}
            </ol>
          </section>

          {!active && role === "company" && !review && <ReviewForm contractId={contract.id} firstName={firstName} />}
          {review && <ReviewCard review={review} companyName={company?.user.name ?? "Buyurtmachi"} />}
        </div>

        <aside className="grid gap-5">
          <EventTimeline events={events} />
          <Card className="p-5">
            <h2 className="display text-[20px] leading-tight">Qanday himoyalangan</h2>
            <ul className="mt-3 grid gap-3 text-[13px]">
              <li>
                <b className="font-semibold">Pul escrow’da.</b> <span className="text-muted">Buyurtmachi pulni oldindan qo‘yadi, dizayner ishlashni bilib boshlaydi.</span>
              </li>
              <li>
                <b className="font-semibold">Har fayl muhrlanadi.</b> <span className="text-muted">SHA-256 va vaqt mualliflikni isbotlaydi.</span>
              </li>
              <li>
                <b className="font-semibold">Qabul qilinsa to‘lanadi.</b> <span className="text-muted">Qaytarilgan bosqich puli escrow’da qoladi.</span>
              </li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
