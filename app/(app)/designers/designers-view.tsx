"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { listDesigners, openBriefs } from "@/lib/queries";
import { matchScore } from "@/lib/match";
import { LEVEL_LABEL, LEVEL_ORDER, SKILL_LABEL, SPECIALTY_LABEL, STYLE_LABEL } from "@/lib/labels";
import { dayMonth, somRange } from "@/lib/format";
import type { Level, Skill, Specialty } from "@/lib/types";
import { Art } from "@/components/art/art";
import { DesignerCard } from "@/components/cards/cards";
import { ButtonLink, Empty, PageHeader } from "@/components/ui/primitives";
import { DesignerFilters, type FilterState } from "@/components/portfolio/designer-filters";
import { normalizeUz } from "@/components/portfolio/options";

export function DesignersView() {
  const sp = useSearchParams();
  const user = useUser();
  const db = useDB();
  const isCompany = user.role === "company";

  const all = listDesigners(db);
  const myBriefs = isCompany ? openBriefs(db).filter((b) => b.companyId === user.id) : [];

  const one = (k: string) => sp.get(k) ?? "";
  const raw = {
    q: one("q").slice(0, 80),
    specialty: one("specialty"),
    skill: one("skill"),
    level: one("level"),
    city: one("city"),
    available: one("available") === "1",
    brief: one("brief"),
  };
  const filters: FilterState = {
    ...raw,
    specialty: Object.hasOwn(SPECIALTY_LABEL, raw.specialty) ? raw.specialty : "",
    skill: Object.hasOwn(SKILL_LABEL, raw.skill) ? raw.skill : "",
    level: Object.hasOwn(LEVEL_LABEL, raw.level) ? raw.level : "",
    city: all.some((d) => d.user.city === raw.city) ? raw.city : "",
    brief: myBriefs.some((b) => b.id === raw.brief) ? raw.brief : "",
  };
  const brief = myBriefs.find((b) => b.id === filters.brief);

  const needle = normalizeUz(filters.q);
  const filtered = all.filter((d) => {
    if (filters.specialty && !d.profile.specialties.includes(filters.specialty as Specialty)) return false;
    if (filters.skill && !d.profile.verifiedSkills.includes(filters.skill as Skill)) return false;
    if (filters.level && d.profile.level !== (filters.level as Level)) return false;
    if (filters.city && d.user.city !== filters.city) return false;
    if (filters.available && !d.profile.available) return false;
    if (needle) {
      const hay = normalizeUz(
        [
          d.user.name,
          d.profile.title,
          d.user.city,
          d.user.bio ?? "",
          ...d.profile.skills.map((s) => SKILL_LABEL[s]),
          ...d.profile.specialties.map((s) => SPECIALTY_LABEL[s]),
          ...d.profile.styleDna.map((s) => STYLE_LABEL[s.style]),
        ].join(" "),
      );
      if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const rows = filtered
    .map((d) => ({ d, match: brief ? matchScore(brief, d.profile, db) : undefined }))
    .sort((a, b) =>
      a.match && b.match
        ? b.match.score - a.match.score
        : Number(b.d.profile.available) - Number(a.d.profile.available) ||
          b.d.profile.verifiedSkills.length - a.d.profile.verifiedSkills.length ||
          b.d.rating - a.d.rating ||
          b.d.profile.views - a.d.profile.views,
    );

  const free = filtered.filter((d) => d.profile.available).length;
  const badges = filtered.reduce((s, d) => s + d.profile.verifiedSkills.length, 0);
  const cities = Array.from(new Set(all.map((d) => d.user.city))).sort((a, b) => a.localeCompare(b));

  return (
    <div className="rise">
      <PageHeader
        eyebrow={isCompany ? "Iste’dodlar" : "Hamkasblar"}
        title="Dizaynerlar"
        description="Har bir ✓ belgi qabul qilingan ish, mahorat sinovi yoki tekshirilgan sertifikat bilan berilgan — so‘z bilan emas."
        actions={
          <>
            <ButtonLink href="/works" variant="ghost">
              Ishlar lentasi
            </ButtonLink>
            {isCompany ? (
              <ButtonLink href="/briefs/new" variant="ghost">
                ✦ Buyurtma yozib, mosini topish
              </ButtonLink>
            ) : (
              <ButtonLink href={`/designers/view?slug=${user.slug}`} variant="ghost">
                Mening profilim
              </ButtonLink>
            )}
          </>
        }
      />

      <DesignerFilters
        initial={filters}
        specialties={(Object.keys(SPECIALTY_LABEL) as Specialty[]).map((s) => ({ value: s, label: SPECIALTY_LABEL[s] }))}
        skills={(Object.keys(SKILL_LABEL) as Skill[]).map((s) => ({ value: s, label: `✓ ${SKILL_LABEL[s]}` }))}
        levels={LEVEL_ORDER.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
        cities={cities.map((c) => ({ value: c, label: c }))}
        briefs={isCompany ? myBriefs.map((b) => ({ value: b.id, label: b.title })) : undefined}
      >
        {brief && (
          <div className="mb-5 flex flex-col gap-4 overflow-hidden rounded-2xl border border-accent/30 bg-accent-soft p-3 sm:flex-row sm:items-center sm:p-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              <Art variant={brief.cover} seed={brief.id} className="h-16 w-16 flex-none rounded-xl" />
              <div className="min-w-0">
                <p className="label text-accent!">✦ Buyurtma bo‘yicha saralandi</p>
                <p className="display mt-1 truncate text-[20px] leading-tight">{brief.title}</p>
                <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted">
                  {somRange(brief.budgetFrom, brief.budgetTo)} · {dayMonth(brief.deadline)} gacha
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
              <p className="font-mono text-[11px] leading-relaxed text-accent">40% ko‘nikma · 25% uslub · 20% reyting · 15% tajriba</p>
              <Link href={`/briefs/view?id=${brief.id}`} className="text-[13px] font-semibold text-accent hover:underline">
                Buyurtmani ochish →
              </Link>
            </div>
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[14px]">
            <b className="display text-[20px]">{rows.length}</b> <span className="text-muted">ta dizayner</span>
            {rows.length > 0 && (
              <span className="text-muted">
                {" "}
                · <span className="text-ok">{free} tasi buyurtma oladi</span> · {badges} ta tasdiqlangan belgi
              </span>
            )}
          </p>
          {brief && <p className="label">Moslik bo‘yicha</p>}
        </div>

        {rows.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ d, match }) => (
              <DesignerCard key={d.user.id} d={d} match={match?.score} />
            ))}
          </div>
        ) : (
          <Empty
            title="Hech kim topilmadi"
            action={
              <ButtonLink href="/designers" variant="ghost">
                Filtrlarni tozalash
              </ButtonLink>
            }
          >
            Qidiruvni qisqartiring yoki filtrlardan birini olib tashlang. «Buyurtma oladi» ko‘pincha ro‘yxatni toraytiradi.
          </Empty>
        )}
      </DesignerFilters>
    </div>
  );
}
