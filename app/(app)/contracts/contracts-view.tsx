"use client";

import Link from "next/link";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { contractsOf, getCompany, milestonesOf } from "@/lib/queries";
import { cn, dateUz, som, somShort } from "@/lib/format";
import type { Contract, DB, Milestone, User } from "@/lib/types";
import { Art } from "@/components/art/art";
import { Avatar, ButtonLink, Chip, Empty, PageHeader, Stat } from "@/components/ui/primitives";
import { currentMilestone, isReturned, ledger } from "@/components/deal/plan";
import { MiniTape } from "@/components/deal/visuals";
import { useReleaseOverdue } from "@/components/deal/live";
import { AUTO_RELEASE_HOURS, isAboutCompany, isAboutDesigner } from "@/lib/rules";
import { designerEarnings } from "@/lib/earnings";

type Row = { c: Contract; ms: Milestone[]; other?: User; review: boolean };

function nextStep(row: Row, role: "designer" | "company"): { text: string; tone: "rose" | "accent" | "muted" | "ok" } {
  const { c, ms } = row;
  if (c.status === "completed") {
    if (!row.review) return { text: role === "company" ? "Dizaynerga sharh qoldiring" : "Buyurtmachini baholang", tone: "rose" };
    return { text: "✓ Barcha bosqichlar to‘landi", tone: "ok" };
  }
  const m = currentMilestone(ms);
  if (!m) return { text: "Yakunlanmoqda", tone: "muted" };
  if (role === "designer") {
    if (m.status === "submitted") return { text: `«${m.title}» buyurtmachi tekshiruvida · ${AUTO_RELEASE_HOURS} soatda avtomatik to‘lanadi`, tone: "muted" };
    if (isReturned(m)) return { text: `↺ «${m.title}» izoh bilan qaytarildi`, tone: "rose" };
    return { text: `Navbatdagi bosqich: «${m.title}»`, tone: "accent" };
  }
  if (m.status === "submitted") return { text: `● «${m.title}» tekshiruvingizni kutmoqda · ${AUTO_RELEASE_HOURS} soat ichida`, tone: "rose" };
  return { text: `Dizayner «${m.title}» ustida ishlamoqda`, tone: "muted" };
}

export function ContractsView() {
  const user = useUser();
  const db: DB = useDB();
  // 72-hour rule: pay overdue submitted milestones (effect, never during render)
  useReleaseOverdue();
  const role = user.role;

  const rows: Row[] = contractsOf(user.id, db)
    .sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "active" ? -1 : 1))
    .map((c) => ({
      c,
      ms: milestonesOf(c.id, db),
      other: db.users.find((u) => u.id === (role === "designer" ? c.companyId : c.designerId)),
      // has THIS viewer already reviewed the other side?
      review: db.reviews.some((r) => r.contractId === c.id && (role === "company" ? isAboutDesigner(r) : isAboutCompany(r))),
    }));

  const activeRows = rows.filter((r) => r.c.status === "active");
  const held = activeRows.reduce((s, r) => s + ledger(r.ms).held, 0);
  const paid = rows.reduce((s, r) => s + ledger(r.ms).paid, 0);
  const waiting = activeRows.filter((r) => {
    const m = currentMilestone(r.ms);
    return role === "company" ? m?.status === "submitted" : m?.status === "held";
  }).length;
  const balance = role === "company" ? getCompany(user.id, db)?.profile.balance : undefined;
  const earned = role === "designer" ? designerEarnings(user.id, db) : undefined;

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Kelishuv"
        title="Shartnomalar"
        description="Har bir shartnoma: NDA, escrow va bosqichli to‘lov. Pul faqat bosqich qabul qilinganda o‘tadi."
        actions={
          role === "company" ? (
            <ButtonLink href="/briefs/new">✦ Yangi brief</ButtonLink>
          ) : (
            <ButtonLink href="/briefs" variant="ghost">
              Mos brieflar →
            </ButtonLink>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Faol" value={activeRows.length} hint={`${rows.length} ta jami`} />
        <Stat
          label={role === "company" ? "Tekshiruvingizda" : "Sizdan kutilmoqda"}
          value={waiting}
          hint={role === "company" ? "bosqich qabul kutmoqda" : "bosqich topshirilishi kerak"}
          tone={waiting ? "rose" : undefined}
        />
        <Stat label="Escrow’da" value={somShort(held).replace(" so‘m", "")} hint="so‘m, platformada" tone="accent" />
        {role === "company" ? (
          <Stat label="Balans (demo)" value={somShort(balance ?? 0).replace(" so‘m", "")} hint={`so‘m · ${somShort(paid)} to‘langan`} />
        ) : (
          <Stat
            label="Ishlab topildi"
            value={somShort(earned?.paidNet ?? paid).replace(" so‘m", "")}
            hint={`so‘m qo‘lingizga · komissiya ${somShort(earned?.feeWithheld ?? 0)}`}
            tone="ok"
          />
        )}
      </div>

      <div className="mt-8 grid gap-4">
        {rows.length === 0 ? (
          <Empty
            title="Hali shartnoma yo‘q"
            action={role === "company" ? <ButtonLink href="/briefs/new">Brief yozish</ButtonLink> : <ButtonLink href="/briefs">Mos brieflarni ko‘rish</ButtonLink>}
          >
            {role === "company"
              ? "Brief e’lon qiling va arizani tanlang. Shartnoma, NDA va escrow avtomatik tuziladi."
              : "Arizangiz tanlansa, shartnoma shu yerda paydo bo‘ladi va pul escrow’ga tushadi."}
          </Empty>
        ) : (
          rows.map((row, i) => {
            const { c, ms, other } = row;
            const brief = db.briefs.find((b) => b.id === c.briefId);
            const step = nextStep(row, role);
            return (
              <Link
                key={c.id}
                href={`/contracts/view?id=${c.id}`}
                className={cn("lift rise grid overflow-hidden rounded-2xl border border-rule bg-sheet sm:grid-cols-[170px_minmax(0,1fr)]", c.status === "completed" && "opacity-90")}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <Art variant={brief?.cover ?? "paper"} seed={brief?.id} sub={brief?.season} label={brief?.category} look={brief?.season} className="h-28 sm:h-full sm:min-h-[180px]" />
                <div className="grid min-w-0 gap-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="label">
                        {c.id} · {dateUz(c.createdAt)}
                      </p>
                      <p className="display mt-1 text-[22px] leading-tight">{brief?.title ?? "Shartnoma"}</p>
                      {other && (
                        <div className="mt-2 flex min-w-0 items-center gap-2 text-[13px] text-muted">
                          <Avatar name={other.name} hue={other.hue} size={24} />
                          <span className="truncate">
                            {other.name} · {role === "designer" ? "buyurtmachi" : "dizayner"}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="grid justify-items-end gap-2">
                      {c.status === "active" ? <Chip tone="accent">● Faol</Chip> : <Chip tone="ok">✓ Yakunlangan</Chip>}
                      <p className="display text-[20px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{som(c.total)}</p>
                    </div>
                  </div>
                  <MiniTape milestones={ms} />
                  <p
                    className={cn(
                      "border-t border-rule pt-3 text-[13px]",
                      step.tone === "rose" ? "font-semibold text-rose" : step.tone === "accent" ? "font-semibold text-accent" : step.tone === "ok" ? "text-ok" : "text-muted",
                    )}
                  >
                    {step.text}
                  </p>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
