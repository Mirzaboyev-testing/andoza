"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import {
  customersOf,
  experienceOf,
  getCompany,
  getDesigner,
  getUserBySlug,
  ordersOf,
  reviewsOf,
  savesOf,
  topWorks,
  worksOf,
  type DesignerView,
  type WorkedWith,
  type WorkItem,
} from "@/lib/queries";
import { SaveDesignerButton } from "@/components/cards/save-button";
import { CoverTileArt } from "@/components/cards/cards";
import { COMPANY_KIND_LABEL, LEVEL_LABEL, LEVEL_ORDER, LEVEL_RULE, PRODUCT_TYPE_LABEL, SKILL_LABEL, SPECIALTY_LABEL } from "@/lib/labels";
import { bannerPhoto } from "@/lib/photos";
import { cn, dateUz, somRange, somShort } from "@/lib/format";
import type { DB, ExperienceItem, Product, Review, ServicePackage, Skill } from "@/lib/types";
import { Art } from "@/components/art/art";
import { StitchGrid, StyleDna } from "@/components/ui/data-viz";
import { Avatar, Bar, ButtonLink, Card, Chip, Empty, Ring, Stat } from "@/components/ui/primitives";
import { EditProfileButton, InviteButton, MessageButton, inviteBriefsFor } from "@/components/portfolio/profile-actions";
import { NewProjectTile, ProjectCard } from "@/components/portfolio/seal";
import { NEXT_LEVEL_TARGET, defaultPackages } from "@/components/portfolio/options";
import { ServicePackages } from "@/components/portfolio/packages";
import { TabList, TabPanel, useTabParam } from "@/components/portfolio/profile-tabs";
import { AddExperienceButton, ExperiencePreview, ExperienceTimeline } from "@/components/portfolio/experience";
import { pageTitle } from "@/lib/env";

const TAB_KEYS = ["umumiy", "ishlar", "xizmatlar", "tajriba", "sharhlar"] as const;
type TabKey = (typeof TAB_KEYS)[number];
const TAB_LABEL: Record<TabKey, string> = {
  umumiy: "Umumiy",
  ishlar: "Ishlar",
  xizmatlar: "Xizmatlar",
  tajriba: "Tajriba",
  sharhlar: "Sharhlar",
};
/** Old ?tab= names (notifications, bookmarks) keep working. */
const TAB_ALIASES: Partial<Record<string, TabKey>> = { loyihalar: "ishlar", dokon: "xizmatlar" };
/** id of the tab bar; in-page links jump here (#profil). */
const TABS_ID = "profil";

function load(slug: string, db: DB): DesignerView | undefined {
  const u = getUserBySlug(slug, db);
  return u && u.role === "designer" ? getDesigner(u.id, db) : undefined;
}

export function DesignerProfileView() {
  const sp = useSearchParams();
  const viewer = useUser();
  const db = useDB();
  const [tab, setTab] = useTabParam(TAB_KEYS, "umumiy", TAB_ALIASES);
  const d = load(sp.get("slug") ?? "", db);
  if (!d) return <DesignerMissing />;

  const { user, profile } = d;
  const isOwner = viewer.id === user.id;
  const isCompany = viewer.role === "company";

  const works = worksOf(user.id, db);
  const fullCards = works.filter((w) => w.full).length;
  const products = db.products.filter((p) => p.designerId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reviews = reviewsOf(user.id, db);
  const customers = customersOf(user.id, db);
  const customerKinds = [...new Set(customers.flatMap((w) => (w.profile ? [COMPANY_KIND_LABEL[w.profile.kind].toLowerCase()] : [])))];
  const experience = experienceOf(profile);
  const languages = profile.languages ?? [];
  const saves = savesOf(user.id, db);
  const packages = profile.packages ?? [];

  const inviteBriefs = isCompany ? inviteBriefsFor(viewer.id, profile, db) : [];
  const best = inviteBriefs[0];
  const balance = isCompany ? (db.companies.find((c) => c.userId === viewer.id)?.balance ?? 0) : 0;

  const base = `/designers/view?slug=${user.slug}`;
  const tabHref = (k: TabKey) => (k === "umumiy" ? `${base}#${TABS_ID}` : `${base}&tab=${k}#${TABS_ID}`);

  // Banner: the designer's studio photo when there is one, then their own works
  // (each links to its card); empty slots are plain drawings, never someone else's photo.
  const banner = bannerPhoto(user.id);
  const tiles = d.tiles.slice(0, banner ? 4 : 5);

  const counts: Record<TabKey, number | undefined> = {
    umumiy: undefined,
    ishlar: works.length,
    xizmatlar: packages.length + products.length,
    tajriba: experience.length,
    sharhlar: reviews.length,
  };

  return (
    <div className="rise">
      <title>{pageTitle(user.name)}</title>
      {/* ---------- banner + cover mosaic ---------- */}
      <section
        aria-label="Portfolio muqovasi"
        className="grid h-[230px] grid-cols-[2fr_1fr] grid-rows-2 gap-1.5 overflow-hidden rounded-3xl sm:h-[330px] sm:grid-cols-4 lg:h-[360px]"
      >
        {banner && (
          <div className="row-span-2 h-full w-full overflow-hidden rounded-md sm:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner} alt={`${user.name} ustaxonasida`} className="h-full w-full object-cover" style={{ objectPosition: "50% 28%" }} />
          </div>
        )}
        {tiles.map((tile, j) => {
          const project = tile.project;
          const i = j + (banner ? 1 : 0);
          const cls = cn("h-full w-full", i === 0 && "row-span-2 sm:col-span-2", i >= 3 && "hidden sm:block", "rounded-md");
          const art = <CoverTileArt tile={tile} caption className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />;
          return project ? (
            <Link key={j} href={`/portfolio/view?id=${project.id}`} className={cn(cls, "group block overflow-hidden")} aria-label={`${project.title} jarayon kartasi`}>
              {art}
            </Link>
          ) : (
            <div key={j} className={cn(cls, "overflow-hidden")}>
              {art}
            </div>
          );
        })}
      </section>

      {/* ---------- identity ---------- */}
      <section className="relative px-1 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="relative z-[1] -mt-12 w-fit rounded-full sm:-mt-14">
              <Avatar name={user.name} id={user.id} hue={user.hue} size={104} className="shadow-soft ring-[5px] ring-sheet" />
            </div>
            <h1 className="display mt-3 text-[38px] leading-[1.02] sm:text-[50px]">{user.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted">
              <span className="text-ink">{profile.title}</span>
              <span aria-hidden>·</span>
              <span className="font-semibold text-accent">{LEVEL_LABEL[profile.level]}</span>
              <span aria-hidden>·</span>
              <span>{user.city}</span>
              <span aria-hidden>·</span>
              <span className={profile.available ? "font-semibold text-ok" : "font-semibold text-warn"}>
                {profile.available ? "● Buyurtma oladi" : "○ Band"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && (
              <>
                <EditProfileButton
                  profile={{
                    title: profile.title,
                    bio: user.bio ?? "",
                    city: user.city,
                    rateFrom: profile.rateFrom,
                    rateTo: profile.rateTo,
                    available: profile.available,
                    skills: profile.skills,
                    verifiedSkills: profile.verifiedSkills,
                    languages,
                    packages: packages.length ? packages : defaultPackages(user.id, profile.rateFrom, profile.specialties),
                  }}
                />
                <ButtonLink href="/portfolio/new">+ Jarayon kartasi</ButtonLink>
              </>
            )}
            {isCompany && (
              <>
                <InviteButton designerId={user.id} designerName={user.name} briefs={inviteBriefs} />
                <SaveDesignerButton designerId={user.id} />
                <MessageButton name={user.name} />
              </>
            )}
            {!isOwner && !isCompany && <MessageButton name={user.name} />}
          </div>
        </div>

        {isCompany && best && (
          <div className="mt-5 flex w-fit max-w-full items-center gap-3 rounded-2xl border border-rule bg-sheet p-3 pr-4">
            <Ring value={best.score} />
            <p className="min-w-0 text-[13px] leading-snug">
              <span className="block text-muted">Buyurtmangizga moslik</span>
              <span className="block truncate font-semibold">«{best.title}»</span>
            </p>
          </div>
        )}

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12px] text-muted">
          <div className="flex gap-1.5">
            <dt>Loyiha narxi</dt>
            <dd className="text-ink">{somRange(profile.rateFrom, profile.rateTo)}</dd>
          </div>
          {languages.length > 0 && (
            <div className="flex min-w-0 gap-1.5">
              <dt>Tillar</dt>
              <dd className="text-ink">{languages.join(", ")}</dd>
            </div>
          )}
          <div className="flex gap-1.5">
            <dt>Ko‘rishlar</dt>
            <dd className="text-ink">{profile.views.toLocaleString("ru-RU")}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>ANDOZA’da</dt>
            <dd className="text-ink">{new Date(user.createdAt).getFullYear()}-yildan</dd>
          </div>
        </dl>
      </section>

      {/* ---------- key stats ---------- */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="To‘liq karta (7/7)" value={fullCards} hint={`${works.length} ta kartadan`} />
        <Stat label="Hamkor biznes" value={customers.length} hint={customers.length ? customerKinds.join(", ") || "buyurtmachilar" : "Hali hamkor yo‘q"} />
        <Stat
          label="Reyting"
          value={d.rating ? d.rating.toString().replace(".", ",") : "—"}
          hint={d.reviewCount ? `${d.reviewCount} ta sharh` : "Hali sharh yo‘q"}
        />
        <Stat label="Muddatida" value={`${profile.onTime}%`} hint="bosqichlar o‘z vaqtida" tone={profile.onTime >= 90 ? "ok" : undefined} />
        <div className="col-span-2 md:col-span-1">
          <Stat label="Saqlaganlar" value={saves} hint={saves ? "buyurtmachi ro‘yxatida" : "Hali hech kim saqlamagan"} tone={saves ? "accent" : undefined} />
        </div>
      </div>

      {/* ---------- tabs ---------- */}
      <div id={TABS_ID} className="mt-10 scroll-mt-20">
        <TabList
          idBase={TABS_ID}
          label="Profil bo‘limlari"
          active={tab}
          onSelect={setTab}
          tabs={TAB_KEYS.map((k) => ({ key: k, label: TAB_LABEL[k], count: counts[k] }))}
        />
      </div>

      <TabPanel idBase={TABS_ID} tab={tab} className="mt-6">
        {tab === "umumiy" && (
          <OverviewTab
            d={d}
            db={db}
            isOwner={isOwner}
            works={works}
            experience={experience}
            hrefWorks={tabHref("ishlar")}
            hrefExperience={tabHref("tajriba")}
          />
        )}

        {tab === "ishlar" &&
          (works.length || isOwner ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {isOwner && <NewProjectTile />}
              {works.map((w) => (
                <ProjectCard key={w.project.id} project={w.project} stages={w.stages} image={w.image} />
              ))}
            </div>
          ) : (
            <Empty title="Hali jarayon kartasi yo‘q">Dizayner birinchi loyihasini muhrlagach, u shu yerda paydo bo‘ladi.</Empty>
          ))}

        {tab === "xizmatlar" && (
          <ServicesTab
            d={d}
            packages={packages}
            products={products}
            mode={isCompany ? "customer" : isOwner ? "owner" : "visitor"}
            balance={balance}
          />
        )}

        {tab === "tajriba" && (
          <section aria-labelledby="experience-title">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div>
                <p className="label text-accent!">Rezyume</p>
                <h2 id="experience-title" className="display mt-1.5 text-[26px] leading-tight">
                  Tajriba va ta’lim
                </h2>
              </div>
              {isOwner ? (
                <AddExperienceButton />
              ) : (
                <p className="max-w-sm text-[13px] leading-snug text-muted">
                  Dizayner o‘zi yozgan. Tekshirilgan ko‘nikmalar «Umumiy»dagi mahorat pasportida ✓ bilan belgilangan.
                </p>
              )}
            </div>
            {experience.length || languages.length ? (
              <ExperienceTimeline items={experience} owner={isOwner} languages={languages} />
            ) : (
              <Empty title="Tajriba hali qo‘shilmagan" action={isOwner ? <AddExperienceButton variant="solid" /> : undefined}>
                {isOwner
                  ? "Ish joylari, o‘qish, sertifikat va tanlovlarni qo‘shing — buyurtmachi sizni LinkedIn’dagi kabi bir qarashda taniydi."
                  : "Dizayner hali ish joyi va o‘qishini yozmagan."}
              </Empty>
            )}
          </section>
        )}

        {tab === "sharhlar" && <ReviewsTab d={d} db={db} reviews={reviews} customers={customers} />}
      </TabPanel>
    </div>
  );
}

/* ---------------- Umumiy ---------------- */

function OverviewTab({
  d,
  db,
  isOwner,
  works,
  experience,
  hrefWorks,
  hrefExperience,
}: {
  d: DesignerView;
  db: DB;
  isOwner: boolean;
  works: WorkItem[];
  experience: ExperienceItem[];
  hrefWorks: string;
  hrefExperience: string;
}) {
  const { user, profile } = d;

  // Level progress toward the next rung (LEVEL_RULE): accepted orders so far, including
  // the ones done before ANDOZA. Senior → Art-direktor has no order target: rule text only.
  const orders = ordersOf(user.id, db);
  const nextLevel = LEVEL_ORDER[LEVEL_ORDER.indexOf(profile.level) + 1];
  const target = NEXT_LEVEL_TARGET[profile.level];
  const levelPct = target ? Math.min(100, Math.round((orders.total / target) * 100)) : 100;

  const unverified = profile.skills.filter((s) => !profile.verifiedSkills.includes(s));
  const activeDays = profile.activity.filter((x) => x > 0).length;
  const top = topWorks(works, 3);

  return (
    <div className="grid gap-4">
      {/* ---------- about · experience ---------- */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <h2 className="display mb-3 text-[22px] leading-tight">Haqida</h2>
          {user.bio ? (
            <p className="max-w-2xl text-[16px] leading-relaxed">{user.bio}</p>
          ) : (
            <p className="max-w-2xl text-[15px] text-muted">{isOwner ? "O‘zingiz haqingizda 2–3 jumla yozing — kompaniyalar avval shuni o‘qiydi." : "Dizayner hali bio yozmagan."}</p>
          )}
          {profile.specialties.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {profile.specialties.map((s) => (
                <Chip key={s} tone="outline">
                  {SPECIALTY_LABEL[s]}
                </Chip>
              ))}
            </div>
          )}
        </Card>
        <ExperiencePreview items={experience} href={hrefExperience} owner={isOwner} />
      </div>

      {/* ---------- passport · stitch · DNA ---------- */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 className="display text-[22px]">Mahorat pasporti</h2>
            <Chip tone="accent">{LEVEL_LABEL[profile.level]}</Chip>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {profile.verifiedSkills.map((s: Skill) => (
              <Chip key={s} tone="ok">
                ✓ {SKILL_LABEL[s]}
              </Chip>
            ))}
            {unverified.map((s) => (
              <Chip key={s} tone="outline">
                {SKILL_LABEL[s]}
              </Chip>
            ))}
            {!profile.skills.length && <span className="text-[13px] text-muted">Ko‘nikmalar hali ko‘rsatilmagan</span>}
          </div>
          <p className="mt-3 text-[12.5px] leading-snug text-muted">Belgini faqat qabul qilingan ish, sinov yoki tekshirilgan sertifikat beradi.</p>
          <div className="seam my-4" />
          <div className="mb-2 flex items-baseline justify-between gap-3 text-[13px]">
            <span>
              {nextLevel ? (
                <>
                  {LEVEL_LABEL[profile.level]} → <b>{LEVEL_LABEL[nextLevel]}</b>
                </>
              ) : (
                <b>Eng yuqori daraja</b>
              )}
            </span>
            {target !== undefined && (
              <span className="font-mono text-[11.5px] text-muted">
                {orders.total} / {target} buyurtma
              </span>
            )}
          </div>
          {(target !== undefined || !nextLevel) && <Bar pct={levelPct} />}
          {nextLevel && <p className={cn("text-[12px] text-muted", target !== undefined && "mt-2")}>Keyingi daraja: {LEVEL_RULE[nextLevel]}</p>}
          {target !== undefined && orders.past > 0 && (
            <p className="mt-1 text-[12px] text-muted">
              ANDOZA’dan oldingi buyurtmalar bilan: {orders.past} tasi oldin, {orders.platform} tasi platformada
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="display text-[22px]">Tikuv izi</h2>
            <span className="label">{activeDays} faol kun</span>
          </div>
          <StitchGrid activity={profile.activity} />
          <p className="mt-3 text-[12.5px] text-muted">Har bir muhrlangan bosqich va topshirilgan ish shu yerda bir katak.</p>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="display text-[22px]">Uslub DNK</h2>
            <span className="label">Loyihalardan</span>
          </div>
          <StyleDna dna={profile.styleDna} />
        </Card>
      </div>

      {/* ---------- top works ---------- */}
      <section aria-labelledby="top-works-title" className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <h2 id="top-works-title" className="display text-[26px] leading-tight">
            Eng yaxshi ishlar
          </h2>
          {works.length > top.length && (
            <Link href={hrefWorks} className="text-[13px] font-semibold text-accent hover:underline">
              Barcha ishlar ({works.length}) →
            </Link>
          )}
        </div>
        {top.length || isOwner ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {top.map((w) => (
              <ProjectCard key={w.project.id} project={w.project} stages={w.stages} image={w.image} />
            ))}
            {isOwner && top.length < 3 && <NewProjectTile />}
          </div>
        ) : (
          <Empty title="Hali jarayon kartasi yo‘q">Dizayner birinchi loyihasini muhrlagach, u shu yerda paydo bo‘ladi.</Empty>
        )}
      </section>
    </div>
  );
}

/* ---------------- Xizmatlar: packages + shop ---------------- */

function ServicesTab({
  d,
  packages,
  products,
  mode,
  balance,
}: {
  d: DesignerView;
  packages: ServicePackage[];
  products: Product[];
  mode: "customer" | "owner" | "visitor";
  balance: number;
}) {
  const { user, profile } = d;
  const sales = products.reduce((s, p) => s + p.sales, 0);
  return (
    <div className="grid gap-12">
      <section aria-labelledby="packages-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 md:mb-8">
          <div>
            <p className="label text-accent!">Belgilangan narx</p>
            <h2 id="packages-title" className="display mt-1.5 text-[26px] leading-tight">
              Xizmat paketlari
            </h2>
          </div>
          <p className="max-w-sm text-[13px] leading-snug text-muted">
            Narx va muddat oldindan ma’lum. Pul escrow’da turadi va har bosqich qabul qilinganda dizaynerga o‘tadi.
          </p>
        </div>
        {packages.length > 0 ? (
          <ServicePackages
            packages={packages}
            designer={{ id: user.id, name: user.name, hue: user.hue, available: profile.available }}
            mode={mode}
            balance={balance}
          />
        ) : mode === "owner" ? (
          <Empty title="Paketlar hali yo‘q">«Profilni tahrirlash» orqali 3 ta paketning narxi va muddatini belgilang — buyurtmachilar bir bosishda buyurtma qiladi.</Empty>
        ) : (
          <Empty title="Paketlar hali yo‘q">Dizayner hali belgilangan narxli paket qo‘shmagan. Ochiq buyurtmangizga taklif qilishingiz mumkin.</Empty>
        )}
      </section>

      <section aria-labelledby="shop-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="label text-accent!">Tayyor mahsulotlar</p>
            <h2 id="shop-title" className="display mt-1.5 text-[26px] leading-tight">
              Do‘kon
            </h2>
          </div>
          {products.length > 0 && (
            <p className="font-mono text-[12px] text-muted">
              {products.length} ta mahsulot · <span className="text-accent">{sales.toLocaleString("ru-RU")} ta sotuv</span>
            </p>
          )}
        </div>
        {products.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((p) => (
              <ProductTile key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <Empty title="Do‘kon hali bo‘sh" action={mode === "owner" ? <ButtonLink href="/shop/new">Andoza qo‘shish</ButtonLink> : undefined}>
            {mode === "owner" ? "Andoza, print yoki tech pack shabloningizni litsenziya bilan soting." : "Dizayner hali mahsulot qo‘shmagan."}
          </Empty>
        )}
      </section>
    </div>
  );
}

/* ---------------- Sharhlar + ishlagan buyurtmachilar ---------------- */

function ReviewsTab({ d, db, reviews, customers }: { d: DesignerView; db: DB; reviews: Review[]; customers: WorkedWith[] }) {
  const { profile } = d;
  return (
    <div className="grid gap-10">
      {reviews.length ? (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Card className="h-fit p-5 lg:sticky lg:top-24">
            <p className="label">O‘rtacha baho</p>
            <p className="display mt-2 text-[56px] leading-none [font-variant-numeric:lining-nums]">{d.rating.toString().replace(".", ",")}</p>
            <Stars value={d.rating} className="mt-2 text-[18px]" />
            <p className="mt-3 text-[13px] text-muted">
              {d.reviewCount} ta sharh · {profile.onTime}% bosqich muddatida
            </p>
            <p className="mt-3 border-t border-rule pt-3 text-[12px] text-muted">Sharhni faqat to‘liq to‘langan shartnoma egasi qoldiradi.</p>
          </Card>
          <ul className="grid gap-3">
            {reviews.map((r) => {
              const c = getCompany(r.companyId, db);
              return (
                <li key={r.id}>
                  <Card className="p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                      <Avatar name={c?.user.name ?? "Mijoz"} id={c?.user.id} hue={c?.user.hue ?? 200} size={42} />
                      <div className="min-w-0 flex-1">
                        {c ? (
                          <Link href={`/companies/view?slug=${c.user.slug}`} className="block truncate font-semibold underline-offset-4 hover:underline">
                            {c.user.name}
                          </Link>
                        ) : (
                          <p className="truncate font-semibold">Buyurtmachi</p>
                        )}
                        <p className="truncate text-[12.5px] text-muted">
                          {c ? COMPANY_KIND_LABEL[c.profile.kind] : "Mijoz"} · {dateUz(r.createdAt)}
                        </p>
                      </div>
                      <Stars value={r.rating} className="text-[15px]" />
                    </div>
                    <blockquote className="display mt-4 text-[20px] italic leading-snug sm:text-[22px]">«{r.text}»</blockquote>
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <Empty title="Hali sharh yo‘q">Birinchi shartnoma yakunlangach, buyurtmachi sharhi shu yerda chiqadi.</Empty>
      )}

      {customers.length > 0 && (
        <section aria-labelledby="customers-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <h2 id="customers-title" className="display text-[26px] leading-tight">
              Ishlagan buyurtmachilar
            </h2>
            <p className="text-[13px] text-muted">Har birining to‘lov intizomini ularning profilida ko‘ring</p>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {customers.map((w) => {
              const jobs = w.contracts + w.past;
              return (
                <li key={w.user.id}>
                  <Link
                    href={`/companies/view?slug=${w.user.slug}`}
                    className="lift flex min-w-0 items-center gap-3 rounded-2xl border border-rule bg-sheet p-3.5"
                  >
                    <Avatar name={w.user.name} id={w.user.id} hue={w.user.hue} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold">{w.user.name}</span>
                      <span className="block truncate text-[12.5px] text-muted">
                        {w.profile ? COMPANY_KIND_LABEL[w.profile.kind] : "Buyurtmachi"}
                        {jobs > 0 && ` · ${jobs} ta ish`}
                      </span>
                    </span>
                    {w.rating !== undefined && <span className="flex-none text-[13px] font-semibold">★ {w.rating}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stars({ value, className }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={cn("inline-flex tracking-[2px]", className)} role="img" aria-label={`5 dan ${value.toString().replace(".", ",")}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} aria-hidden className={i < full ? "text-ink" : "text-rule"}>
          ★
        </span>
      ))}
    </span>
  );
}

function ProductTile({ p }: { p: Product }) {
  const prices = Object.values(p.prices).filter((x): x is number => typeof x === "number");
  const min = prices.length ? Math.min(...prices) : 0;
  return (
    <Link href={`/shop/view?id=${p.id}`} className="lift group block overflow-hidden rounded-2xl border border-rule bg-sheet">
      <div className="relative aspect-[5/4] overflow-hidden">
        <Art variant={p.cover} seed={p.id} src={p.photo} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-3 top-3 rounded-full bg-sheet/90 px-2.5 py-1 text-[11.5px] font-semibold text-ink backdrop-blur">
          {PRODUCT_TYPE_LABEL[p.type]}
        </span>
        {p.exclusiveSold && (
          <span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-semibold text-sheet">Eksklyuziv sotilgan</span>
        )}
      </div>
      <div className="p-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
          {p.formats.join(" · ")}
          {p.sizes ? ` · ${p.sizes}` : ""}
        </p>
        <p className="mt-1.5 text-[15.5px] font-semibold leading-snug">{p.title}</p>
        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-rule pt-3 text-[13px]">
          <span className="font-semibold">{min ? `${somShort(min)}dan` : "—"}</span>
          <span className="text-muted">
            ★ {p.rating.toString().replace(".", ",")} · {p.sales} sotuv
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Unknown slug (was not-found.tsx in the server build). */
function DesignerMissing() {
  return (
    <div className="rise mx-auto grid max-w-xl justify-items-center gap-5 py-10 text-center">
      <title>{pageTitle("Dizayner topilmadi")}</title>
      <div className="grid w-full grid-cols-3 gap-1.5">
        <Art variant="paper" className="aspect-[3/4] rounded-2xl" />
        <Art variant="linen" className="aspect-[3/4] rounded-2xl opacity-70" />
        <Art variant="paper" className="aspect-[3/4] rounded-2xl opacity-40" />
      </div>
      <p className="label text-accent!">404 · Profil</p>
      <h1 className="display text-[38px] leading-tight">Bunday dizayner topilmadi</h1>
      <p className="max-w-sm text-[15px] text-muted">Havola eskirgan yoki profil nomi o‘zgargan bo‘lishi mumkin. Katalogdan qidirib ko‘ring.</p>
      <ButtonLink href="/designers">Dizaynerlar katalogi</ButtonLink>
    </div>
  );
}
