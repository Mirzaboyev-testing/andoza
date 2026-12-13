"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { customersOf, getCompany, getDesigner, getUserBySlug, openBriefs, projectsOf, reviewsOf, stagesOf } from "@/lib/queries";
import { SaveDesignerButton } from "@/components/cards/save-button";
import { matchScore } from "@/lib/match";
import {
  COMPANY_KIND_LABEL,
  LEVEL_LABEL,
  LEVEL_ORDER,
  LEVEL_RULE,
  PRODUCT_TYPE_LABEL,
  SKILL_LABEL,
  STAGE_ORDER,
} from "@/lib/labels";
import { cn, dateUz, dayMonth, isImage, somRange, somShort } from "@/lib/format";
import type { DB, Product, Skill } from "@/lib/types";
import type { DesignerView } from "@/lib/queries";
import { Art } from "@/components/art/art";
import { StitchGrid, StyleDna } from "@/components/ui/data-viz";
import { Avatar, Bar, ButtonLink, Card, Chip, Empty, Ring, Stat } from "@/components/ui/primitives";
import { EditProfileButton, InviteButton, MessageButton, type InviteBrief } from "@/components/portfolio/profile-actions";
import { NewProjectTile, ProjectCard } from "@/components/portfolio/seal";
import { NEXT_LEVEL_TARGET, defaultPackages } from "@/components/portfolio/options";
import { ServicePackages } from "@/components/portfolio/packages";

const TABS = [
  { key: "loyihalar", label: "Loyihalar" },
  { key: "dokon", label: "Do‘kon" },
  { key: "sharhlar", label: "Sharhlar" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function load(slug: string, db: DB): DesignerView | undefined {
  const u = getUserBySlug(slug, db);
  return u && u.role === "designer" ? getDesigner(u.id, db) : undefined;
}

export function DesignerProfileView() {
  const sp = useSearchParams();
  const viewer = useUser();
  const db = useDB();
  const d = load(sp.get("slug") ?? "", db);
  if (!d) return <DesignerMissing />;

  const { user, profile } = d;
  const isOwner = viewer.id === user.id;
  const isCompany = viewer.role === "company";
  const tabParam = sp.get("tab") ?? "";
  const tab: TabKey = TABS.some((t) => t.key === tabParam) ? (tabParam as TabKey) : "loyihalar";

  const projects = projectsOf(user.id, db).map((p) => {
    const stages = stagesOf(p.id, db);
    const img = [...stages].reverse().find((s) => s.fileUrl && isImage(s.fileType, s.fileName));
    return { p, stages, image: img?.fileUrl };
  });
  const fullCards = projects.filter((x) => x.stages.length === STAGE_ORDER.length).length;
  const products = db.products.filter((p) => p.designerId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const sales = products.reduce((s, p) => s + p.sales, 0);
  const reviews = reviewsOf(user.id, db);
  const customers = customersOf(user.id, db);

  // Level progress toward the next rung (LEVEL_RULE): accepted orders so far.
  const completed = db.contracts.filter((c) => c.designerId === user.id && c.status === "completed");
  const orders = new Set([...reviews.map((r) => r.contractId), ...completed.map((c) => c.id)]).size;
  const nextLevel = LEVEL_ORDER[LEVEL_ORDER.indexOf(profile.level) + 1];
  const target = NEXT_LEVEL_TARGET[profile.level];
  const levelPct = target ? Math.min(100, Math.round((orders / target) * 100)) : 100;

  const unverified = profile.skills.filter((s) => !profile.verifiedSkills.includes(s));
  const activeDays = profile.activity.filter((x) => x > 0).length;

  const inviteBriefs: InviteBrief[] = isCompany
    ? openBriefs(db)
        .filter((b) => b.companyId === viewer.id)
        .map((b) => ({
          id: b.id,
          title: b.title,
          cover: b.cover,
          budget: somRange(b.budgetFrom, b.budgetTo),
          deadline: dayMonth(b.deadline),
          score: matchScore(b, profile, db).score,
        }))
        .sort((a, b) => b.score - a.score)
    : [];
  const best = inviteBriefs[0];
  const packages = profile.packages ?? [];
  const balance = isCompany ? (db.companies.find((c) => c.userId === viewer.id)?.balance ?? 0) : 0;

  // Cover mosaic: a tile links to the project that uses the same visual, if any.
  const tiles = profile.covers.slice(0, 5).map((variant) => ({ variant, project: projects.find((x) => x.p.cover === variant)?.p }));

  return (
    <div className="rise">
      <title>{`${user.name} · ANDOZA`}</title>
      {/* ---------- cover mosaic ---------- */}
      <section
        aria-label="Portfolio muqovasi"
        className="grid h-[230px] grid-cols-[2fr_1fr] grid-rows-2 gap-1.5 overflow-hidden rounded-3xl sm:h-[330px] sm:grid-cols-4 lg:h-[360px]"
      >
        {tiles.map(({ variant, project }, i) => {
          const cls = cn(
            "h-full w-full",
            i === 0 && "row-span-2 sm:col-span-2",
            i >= 3 && "hidden sm:block",
            "rounded-md",
          );
          const art = (
            <Art
              variant={variant}
              seed={project?.id ?? `${user.id}-${i}`}
              src={project?.photo}
              label={project?.title}
              sub={project ? project.season : undefined}
              className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
            />
          );
          return project ? (
            <Link key={i} href={`/portfolio/view?id=${project.id}`} className={cn(cls, "group block overflow-hidden")} aria-label={`${project.title} jarayon kartasi`}>
              {art}
            </Link>
          ) : (
            <div key={i} className={cn(cls, "overflow-hidden")}>
              {art}
            </div>
          );
        })}
      </section>

      {/* ---------- identity ---------- */}
      <section className="relative px-1 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="relative z-[1] -mt-11 w-fit rounded-full">
              <Avatar name={user.name} hue={user.hue} size={84} className="shadow-soft ring-[5px] ring-sheet" />
            </div>
            <h1 className="display mt-3 text-[38px] leading-[1.02] sm:text-[50px]">{user.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted">
              <span className="text-ink">{profile.title}</span>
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
                    packages: packages.length ? packages : defaultPackages(user.id, profile.rateFrom),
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

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
          {user.bio ? (
            <p className="max-w-2xl text-[16px] leading-relaxed">{user.bio}</p>
          ) : (
            <p className="max-w-2xl text-[15px] text-muted">{isOwner ? "O‘zingiz haqingizda 2–3 jumla yozing — kompaniyalar avval shuni o‘qiydi." : "Dizayner hali bio yozmagan."}</p>
          )}
          {isCompany && best && (
            <div className="flex items-center gap-3 rounded-2xl border border-rule bg-sheet p-3 pr-4 lg:max-w-[340px]">
              <Ring value={best.score} />
              <p className="min-w-0 text-[13px] leading-snug">
                <span className="block text-muted">Briefingizga moslik</span>
                <span className="block truncate font-semibold">«{best.title}»</span>
              </p>
            </div>
          )}
        </div>

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12px] text-muted">
          <div className="flex gap-1.5">
            <dt>Loyiha narxi</dt>
            <dd className="text-ink">{somRange(profile.rateFrom, profile.rateTo)}</dd>
          </div>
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

      {/* ---------- passport · stitch · DNA ---------- */}
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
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
            {target && (
              <span className="font-mono text-[11.5px] text-muted">
                {orders} / {target} buyurtma
              </span>
            )}
          </div>
          <Bar pct={levelPct} />
          {nextLevel && <p className="mt-2 text-[12px] text-muted">Keyingi daraja: {LEVEL_RULE[nextLevel]}</p>}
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

      {/* ---------- stats ---------- */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Loyihalar" value={d.projectCount} hint={`${fullCards} ta to‘liq jarayon kartasi`} />
        <Stat
          label="Reyting"
          value={d.rating ? d.rating.toString().replace(".", ",") : "—"}
          hint={d.reviewCount ? `${d.reviewCount} ta sharh` : "Hali sharh yo‘q"}
        />
        <Stat label="Muddatida" value={`${profile.onTime}%`} hint="bosqichlar o‘z vaqtida" tone={profile.onTime >= 90 ? "ok" : undefined} />
        <Stat label="Do‘kon sotuvlari" value={sales.toLocaleString("ru-RU")} hint={`${products.length} ta mahsulot`} tone="accent" />
      </div>

      {/* ---------- service packages ---------- */}
      {(packages.length > 0 || isOwner) && (
        <section aria-labelledby="packages-title" className="mt-10">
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
              mode={isCompany ? "customer" : isOwner ? "owner" : "visitor"}
              balance={balance}
            />
          ) : (
            <Empty title="Paketlar hali yo‘q">«Profilni tahrirlash» orqali 3 ta paketning narxi va muddatini belgilang — buyurtmachilar bir bosishda buyurtma qiladi.</Empty>
          )}
        </section>
      )}

      {/* ---------- customers worked with ---------- */}
      {customers.length > 0 && (
        <section aria-labelledby="customers-title" className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
            <h2 id="customers-title" className="display text-[26px] leading-tight">
              Ishlagan buyurtmachilar
            </h2>
            <p className="text-[13px] text-muted">Har birining to‘lov intizomini ularning profilida ko‘ring</p>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {customers.map((w) => (
              <li key={w.user.id}>
                <Link
                  href={`/companies/view?slug=${w.user.slug}`}
                  className="lift flex min-w-0 items-center gap-3 rounded-2xl border border-rule bg-sheet p-3.5"
                >
                  <Avatar name={w.user.name} hue={w.user.hue} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{w.user.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {w.profile ? COMPANY_KIND_LABEL[w.profile.kind] : "Buyurtmachi"}
                      {w.contracts + w.completed > 0 && ` · ${Math.max(w.contracts, w.completed)} ta ish`}
                    </span>
                  </span>
                  {w.rating !== undefined && <span className="flex-none text-[13px] font-semibold">★ {w.rating}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- tabs ---------- */}
      <nav aria-label="Profil bo‘limlari" className="mt-10 flex gap-1 border-b border-rule">
        {TABS.map((t) => {
          const count = t.key === "loyihalar" ? projects.length : t.key === "dokon" ? products.length : reviews.length;
          const on = t.key === tab;
          return (
            <Link
              key={t.key}
              href={t.key === "loyihalar" ? `/designers/view?slug=${user.slug}` : `/designers/view?slug=${user.slug}&tab=${t.key}`}
              scroll={false}
              aria-current={on ? "page" : undefined}
              className={cn(
                "-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 pb-3 pt-1 text-[14px] font-semibold transition sm:gap-2 sm:px-4 sm:text-[14.5px]",
                on ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              <span className={cn("rounded-full px-1.5 py-0.5 font-mono text-[10.5px]", on ? "bg-ink text-sheet" : "bg-rule/70 text-muted")}>{count}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6">
        {tab === "loyihalar" &&
          (projects.length || isOwner ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {isOwner && <NewProjectTile />}
              {projects.map(({ p, stages, image }) => (
                <ProjectCard key={p.id} project={p} stages={stages} image={image} />
              ))}
            </div>
          ) : (
            <Empty title="Hali jarayon kartasi yo‘q">Dizayner birinchi loyihasini muhrlagach, u shu yerda paydo bo‘ladi.</Empty>
          ))}

        {tab === "dokon" &&
          (products.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => (
                <ProductTile key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <Empty
              title="Do‘kon hali bo‘sh"
              action={isOwner ? <ButtonLink href="/shop/new">Andoza qo‘shish</ButtonLink> : undefined}
            >
              {isOwner ? "Andoza, print yoki tech pack shabloningizni litsenziya bilan soting." : "Dizayner hali mahsulot qo‘shmagan."}
            </Empty>
          ))}

        {tab === "sharhlar" &&
          (reviews.length ? (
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
                          <Avatar name={c?.user.name ?? "Mijoz"} hue={c?.user.hue ?? 200} size={42} />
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
          ))}
      </div>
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
        <Art variant={p.cover} seed={p.id} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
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
      <title>Dizayner topilmadi · ANDOZA</title>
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
