"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import {
  briefsOfCompany,
  companyTrust,
  getCompany,
  getDesigner,
  getUserBySlug,
  reviewsOfCompany,
  verifiedClient,
  type CompanyTrust,
  type DesignerView,
} from "@/lib/queries";
import { matchScore } from "@/lib/match";
import { COMPANY_KIND_LABEL } from "@/lib/labels";
import { AUTO_RELEASE_HOURS, activeProposals } from "@/lib/rules";
import { cn, dateUz, somShort } from "@/lib/format";
import { BriefCard } from "@/components/cards/cards";
import { Avatar, ButtonLink, Empty, SectionHead } from "@/components/ui/primitives";
import { NotFoundView } from "@/components/ui/page-states";
import { TrustChip } from "@/components/brief/bits";
import { pageTitle } from "@/lib/env";

// Buyurtmachi profili: the customer's payment record, computed by the platform.
// Answers the designer's real question before taking a brief: "will they pay?"

function hoursLabel(h: number): string {
  if (h < 1) return "1 soat";
  if (h < 48) return `${h} soat`;
  return `${Math.round(h / 24)} kun`;
}

export function CompanyProfileView() {
  const sp = useSearchParams();
  const db = useDB();
  const viewer = useUser();
  const slug = sp.get("slug") ?? "";
  const found = getUserBySlug(slug, db);
  const company = found && found.role === "company" ? getCompany(found.id, db) : undefined;

  if (!company) {
    return (
      <NotFoundView
        title="Buyurtmachi topilmadi"
        text="Havola eskirgan yoki bu buyurtmachi sizning demo nusxangizda yo‘q."
        href="/briefs"
        cta="Buyurtmalarga"
      />
    );
  }

  const { user, profile } = company;
  const trust = companyTrust(user.id, db);
  const reviews = reviewsOfCompany(user.id, db);
  const open = briefsOfCompany(user.id, db).filter((b) => b.status === "open");
  // Worked with: contracts, reviews either way (customer about designer or designer about customer)
  // and process cards where this customer accepted a stage.
  const designerIds = Array.from(
    new Set([
      ...db.contracts.filter((c) => c.companyId === user.id).map((c) => c.designerId),
      ...db.reviews.filter((r) => r.companyId === user.id).map((r) => r.designerId),
      ...db.projects.filter((p) => verifiedClient(p, db)?.id === user.id).map((p) => p.designerId),
    ]),
  );
  const designers = designerIds.map((id) => getDesigner(id, db)).filter((d): d is DesignerView => Boolean(d));
  const me = viewer.role === "designer" ? getDesigner(viewer.id, db) : undefined;
  const own = viewer.id === user.id;

  return (
    <div className="rise">
      <title>{pageTitle(user.name)}</title>

      {/* header */}
      <header className="mb-6 overflow-hidden rounded-3xl border border-rule bg-sheet">
        <div className="pattern-paper h-20 border-b border-rule sm:h-24" aria-hidden />
        <div className="px-5 pb-6 sm:px-8 sm:pb-7">
          <div className="-mt-11 flex flex-wrap items-end justify-between gap-3">
            <Avatar name={user.name} id={user.id} hue={user.hue} size={84} className="ring-4 ring-sheet" />
            {own ? (
              <ButtonLink href="/briefs/new" size="sm">
                ✦ Yangi buyurtma
              </ButtonLink>
            ) : open.length > 0 ? (
              <a href="#ochiq" className="text-[13px] font-semibold text-accent hover:underline">
                {open.length} ta ochiq buyurtma ↓
              </a>
            ) : null}
          </div>
          <p className="label mt-4 text-accent!">Buyurtmachi · {COMPANY_KIND_LABEL[profile.kind]}</p>
          <h1 className="display mt-1.5 text-[34px] leading-[1.05] sm:text-[42px]">{user.name}</h1>
          <p className="mt-1.5 text-[14px] text-muted">
            {user.city} · ANDOZA’da {new Date(user.createdAt).getFullYear()}-yildan · {trust.briefs} ta buyurtma
          </p>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink">{profile.about}</p>
          {user.bio && user.bio !== profile.about && <p className="mt-2 max-w-2xl text-[14px] italic leading-relaxed text-muted">«{user.bio}»</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <TrustChip trust={trust} />
            {trust.completed > 0 && (
              <span className="inline-flex h-7 items-center rounded-full border border-rule px-2.5 text-[12px] font-medium text-ink">
                {trust.completed} ta yakunlangan shartnoma
              </span>
            )}
          </div>
          {own && (
            <p className="mt-4 rounded-xl bg-accent-soft px-3.5 py-2.5 text-[13px] text-accent">
              Dizaynerlar sizni shunday ko‘radi. Raqamlarni platforma escrow tarixidan hisoblaydi, ularni tahrirlab bo‘lmaydi.
            </p>
          )}
        </div>
      </header>

      <TrustBand trust={trust} />

      {/* open briefs */}
      <div id="ochiq" className="scroll-mt-24">
        <SectionHead title="Ochiq buyurtmalar" action={<span className="label">{open.length} ta</span>} />
      </div>
      {open.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {open.map((b) => (
            <BriefCard
              key={b.id}
              brief={b}
              company={user}
              match={me ? matchScore(b, me.profile, db).score : undefined}
              proposals={activeProposals(db.proposals, b.id).length}
            />
          ))}
        </div>
      ) : (
        <Empty title="Hozir ochiq buyurtma yo‘q">Yangi buyurtma e’lon qilinganda mos dizaynerlarga xabar boradi.</Empty>
      )}

      <div className="mt-2 grid gap-x-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* reviews from designers */}
        <section>
          <SectionHead title="Dizaynerlar fikri" action={trust.ratingCount ? <span className="label">★ {String(trust.rating).replace(".", ",")}</span> : undefined} />
          {reviews.length ? (
            <ul className="grid gap-3">
              {reviews.map((r) => {
                const d = designers.find((x) => x.user.id === r.designerId);
                return (
                  <li key={r.id} className="rounded-2xl border border-rule bg-sheet p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={d?.user.name ?? "Dizayner"} id={d?.user.id} hue={d?.user.hue} size={38} />
                      <div className="min-w-0 flex-1">
                        {d ? (
                          <Link href={`/designers/view?slug=${d.user.slug}`} className="block truncate text-[14px] font-semibold hover:underline">
                            {d.user.name}
                          </Link>
                        ) : (
                          <p className="text-[14px] font-semibold">Dizayner</p>
                        )}
                        <p className="truncate text-[12px] text-muted">{d?.profile.title}</p>
                      </div>
                      <span className="flex-none font-mono text-[13px] tracking-[0.05em]" role="img" aria-label={`${r.rating} / 5`}>
                        <span className="text-ink">{"★".repeat(r.rating)}</span>
                        <span className="text-rule">{"★".repeat(Math.max(0, 5 - r.rating))}</span>
                      </span>
                    </div>
                    <p className="mt-3 text-[14.5px] leading-relaxed text-ink">«{r.text}»</p>
                    <p className="mt-2 font-mono text-[11px] text-muted">{dateUz(r.createdAt)}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="Hali sharh yo‘q">Birinchi shartnoma yakunlangach, dizayner bu buyurtmachi haqida fikr qoldiradi.</Empty>
          )}
        </section>

        {/* designers who worked with this customer */}
        <section>
          <SectionHead title="Ishlagan dizaynerlar" />
          {designers.length ? (
            <ul className="grid gap-2">
              {designers.map((d) => {
                const deals = db.contracts.filter((c) => c.companyId === user.id && c.designerId === d.user.id).length;
                return (
                  <li key={d.user.id}>
                    <Link
                      href={`/designers/view?slug=${d.user.slug}`}
                      className="lift flex items-center gap-3 rounded-2xl border border-rule bg-sheet p-3"
                    >
                      <Avatar name={d.user.name} id={d.user.id} hue={d.user.hue} size={42} />
                      <span className="min-w-0 flex-1">
                        <span className="display block truncate text-[17px] leading-tight">{d.user.name}</span>
                        <span className="block truncate text-[12px] text-muted">{d.profile.title}</span>
                      </span>
                      {deals > 0 && <span className="flex-none font-mono text-[11px] text-muted">{deals} ta shartnoma</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-rule px-4 py-6 text-center text-[13.5px] text-muted">
              Hali hech kim bilan ishlamagan. Birinchi shartnomada ham pul ish boshlanishidan oldin escrow’ga tushadi.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function TrustBand({ trust }: { trust: CompanyTrust }) {
  const tiles: { label: string; value: string; small?: boolean; hint: string }[] = [
    {
      label: "Escrow’ga qo‘yilgan jami",
      value: trust.escrowTotal ? somShort(trust.escrowTotal).replace(" so‘m", "") : "0",
      hint: trust.contracts ? `so‘m · ${trust.contracts} ta shartnoma` : "hali shartnoma yo‘q",
    },
    trust.payOnTimePct === null
      ? { label: "To‘lov intizomi", value: "Hali tarix yo‘q", small: true, hint: "to‘langan bosqich hali yo‘q" }
      : {
          label: "To‘lov intizomi",
          value: `${trust.payOnTimePct}%`,
          hint: `${trust.paidMilestones} bosqichdan ${trust.paidMilestones - trust.autoReleased} tasini o‘zi qabul qilgan`,
        },
    {
      label: "O‘rtacha qabul vaqti",
      value: trust.avgReviewHours === null ? "—" : hoursLabel(trust.avgReviewHours),
      hint: `topshiriqdan to‘lovgacha · chegara ${AUTO_RELEASE_HOURS} soat`,
    },
    {
      label: "Dizaynerlar bahosi",
      value: trust.ratingCount ? `★ ${String(trust.rating).replace(".", ",")}` : "—",
      hint: trust.ratingCount ? `${trust.ratingCount} ta sharh` : "hali sharh yo‘q",
    },
  ];
  return (
    <section aria-labelledby="trust-h" className="rounded-3xl bg-ink p-5 text-sheet sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="trust-h" className="display text-[26px] leading-tight sm:text-[30px]">
          To‘lov intizomi
        </h2>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] opacity-70">platforma hisoblaydi · tahrirlab bo‘lmaydi</p>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-sheet/15 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex min-w-0 flex-col bg-ink p-4 sm:p-5">
            <dt className="font-mono text-[10px] uppercase leading-snug tracking-[0.09em] opacity-70">{t.label}</dt>
            <dd className={cn("display mt-2 leading-none [font-variant-numeric:lining-nums]", t.small ? "text-[20px] sm:text-[22px]" : "text-[30px] sm:text-[36px]")}>
              {t.value}
            </dd>
            <p className="mt-2 text-[12px] leading-snug opacity-75">{t.hint}</p>
          </div>
        ))}
      </dl>
      <p className="mt-5 max-w-3xl text-[14px] leading-relaxed opacity-85">
        Pul ish boshlanishidan oldin platformada turadi. Dizayner bosqichni topshirgach, buyurtmachi {AUTO_RELEASE_HOURS} soat ichida qabul qiladi
        yoki izoh bilan qaytaradi; javob bo‘lmasa, to‘lov dizaynerga avtomatik o‘tadi. Shuning uchun bu raqamlar va’da emas, buyurtmachining
        haqiqiy to‘lov tarixi.
      </p>
      {(trust.autoReleased > 0 || trust.returns > 0) && (
        <p className="mt-3 font-mono text-[11.5px] opacity-75">
          {trust.returns > 0 && `${trust.returns} marta izoh bilan qaytarilgan`}
          {trust.returns > 0 && trust.autoReleased > 0 && " · "}
          {trust.autoReleased > 0 && `${trust.autoReleased} bosqich javobsiz qolib, avtomatik to‘langan`}
        </p>
      )}
    </section>
  );
}
