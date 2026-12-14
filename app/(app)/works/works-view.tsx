"use client";

import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { listWorks, type DesignerView, type WorkItem } from "@/lib/queries";
import { CATEGORIES, SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import type { Skill, Style } from "@/lib/types";
import { ButtonLink, Empty, PageHeader } from "@/components/ui/primitives";
import { WorkCard } from "@/components/portfolio/work-card";
import { WorksFilters, type WorksFilterState, type WorksSort } from "@/components/portfolio/works-filters";
import { InviteButton, inviteBriefsFor, type InviteBrief } from "@/components/portfolio/profile-actions";
import { normalizeUz } from "@/components/portfolio/options";

// /works — every designer's process cards as one photo feed (LinkedIn / Behance idea).

const SORTS: WorksSort[] = ["", "toliq", "reyting"];
const newest = (a: WorkItem, b: WorkItem) => b.project.createdAt.localeCompare(a.project.createdAt);

export function WorksView() {
  const sp = useSearchParams();
  const user = useUser();
  const db = useDB();
  const isCompany = user.role === "company";
  const all = listWorks(db);

  const one = (k: string) => sp.get(k) ?? "";
  const filters: WorksFilterState = {
    q: one("q").slice(0, 80),
    category: (CATEGORIES as readonly string[]).includes(one("category")) ? one("category") : "",
    style: Object.hasOwn(STYLE_LABEL, one("style")) ? one("style") : "",
    skill: Object.hasOwn(SKILL_LABEL, one("skill")) ? one("skill") : "",
    available: one("available") === "1",
    sort: (SORTS as string[]).includes(one("sort")) ? (one("sort") as WorksSort) : "",
  };

  const needle = normalizeUz(filters.q);
  const rows = all.filter(({ project: p, designer: d }) => {
    if (filters.category && p.category !== filters.category) return false;
    if (filters.style && !d.profile.styleDna.some((s) => s.style === (filters.style as Style))) return false;
    if (filters.skill && !d.profile.skills.includes(filters.skill as Skill)) return false;
    if (filters.available && !d.profile.available) return false;
    if (needle) {
      const hay = normalizeUz(
        [p.title, p.category, p.season, p.fabric ?? "", p.client ?? "", p.summary ?? "", d.user.name, d.profile.title, d.user.city].join(" "),
      );
      if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  if (filters.sort === "toliq") rows.sort((a, b) => b.done - a.done || Number(Boolean(b.approvedBy)) - Number(Boolean(a.approvedBy)) || newest(a, b));
  if (filters.sort === "reyting") rows.sort((a, b) => b.designer.rating - a.designer.rating || b.designer.reviewCount - a.designer.reviewCount || newest(a, b));

  // Filter options: only what exists in the feed (the selected value always stays).
  const categories = CATEGORIES.filter((c) => c === filters.category || all.some((w) => w.project.category === c));
  const skills = (Object.keys(SKILL_LABEL) as Skill[]).filter((s) => s === filters.skill || all.some((w) => w.designer.profile.skills.includes(s)));

  const full = rows.filter((w) => w.full).length;
  const verified = rows.filter((w) => w.approvedBy).length;
  const authors = new Set(rows.map((w) => w.designer.user.id)).size;

  // Invite modal data, once per designer (customers only).
  const briefCache = new Map<string, InviteBrief[]>();
  const briefsFor = (d: DesignerView) => {
    let list = briefCache.get(d.user.id);
    if (!list) {
      list = inviteBriefsFor(user.id, d.profile, db);
      briefCache.set(d.user.id, list);
    }
    return list;
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Portfolio lentasi"
        title="Ishlar"
        description="Dizaynerlarning jarayon kartalari: moodboard’dan lookbook’gacha har bosqich muallif nomiga muhrlangan. ✓ — ishni buyurtmachi qabul qilgan."
        actions={
          isCompany ? (
            <ButtonLink href="/designers" variant="ghost">
              Dizaynerlar katalogi
            </ButtonLink>
          ) : (
            <ButtonLink href="/portfolio/new">+ Jarayon kartasi</ButtonLink>
          )
        }
      />

      <WorksFilters
        initial={filters}
        categories={categories.map((c) => ({ value: c, label: c }))}
        styles={(Object.keys(STYLE_LABEL) as Style[]).map((s) => ({ value: s, label: STYLE_LABEL[s] }))}
        skills={skills.map((s) => ({ value: s, label: SKILL_LABEL[s] }))}
      >
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[14px]">
            <b className="display text-[20px]">{rows.length}</b> <span className="text-muted">ta ish</span>
            {rows.length > 0 && (
              <span className="text-muted">
                {" "}
                · {authors} dizayner · {full} tasi to‘liq jarayon · <span className="text-ok">{verified} tasi buyurtmachi tasdiqlagan</span>
              </span>
            )}
          </p>
          {filters.sort && <p className="label">{filters.sort === "toliq" ? "To‘liq jarayon bo‘yicha" : "Reyting bo‘yicha"}</p>}
        </div>

        {rows.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((w) => (
              <WorkCard
                key={w.project.id}
                w={w}
                action={
                  isCompany ? (
                    <InviteButton
                      designerId={w.designer.user.id}
                      designerName={w.designer.user.name}
                      briefs={briefsFor(w.designer)}
                      label="Buyurtmaga taklif qilish"
                      variant="ghost"
                      size="sm"
                      className="w-full"
                    />
                  ) : undefined
                }
              />
            ))}
          </div>
        ) : all.length ? (
          <Empty
            title="Hech narsa topilmadi"
            action={
              <ButtonLink href="/works" variant="ghost">
                Filtrlarni tozalash
              </ButtonLink>
            }
          >
            Qidiruvni qisqartiring yoki filtrlardan birini olib tashlang. «Buyurtma oladi» va toifa ko‘pincha ro‘yxatni toraytiradi.
          </Empty>
        ) : (
          <Empty title="Hali ish yo‘q" action={!isCompany ? <ButtonLink href="/portfolio/new">Birinchi jarayon kartasi</ButtonLink> : undefined}>
            Dizaynerlar jarayon kartasini ochgach, ishlar shu lentada paydo bo‘ladi.
          </Empty>
        )}
      </WorksFilters>
    </div>
  );
}
