"use client";

import { useState } from "react";
import type { Milestone, ServicePackage } from "@/lib/types";
import { cn, dayMonth, som, somShort } from "@/lib/format";
import { orderPackage } from "@/lib/actions/portfolio";
import { planFromDeliverables, splitTotal } from "@/components/deal/plan";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { EscrowTape } from "@/components/ui/data-viz";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Avatar, Button, Chip } from "@/components/ui/primitives";
import { DAY_MS, PACKAGE_TIERS, TIER_LABEL } from "./options";

// "Xizmat paketlari": fixed-price offers on the designer profile. A customer orders
// one in a click; the money goes into escrow before the work starts.

type DesignerInfo = { id: string; name: string; hue: number; available: boolean };

function OrderForm({ pkg, designer, balance }: { pkg: ServicePackage; designer: DesignerInfo; balance: number }) {
  const close = useCloseModal();
  const [openedAt] = useState(() => Date.now());
  const total = Math.round(pkg.price);
  const after = balance - total;
  const enough = after >= 0;
  const due = new Date(openedAt + pkg.days * DAY_MS).toISOString();
  const preview: Milestone[] = splitTotal(total, planFromDeliverables(pkg.deliverables)).map((m) => ({
    id: `preview-${m.order}`,
    contractId: "preview",
    order: m.order,
    title: m.title,
    pct: m.pct,
    amount: m.amount,
    status: "held",
    checklist: m.checklist,
    formats: m.formats,
    stage: m.stage,
  }));

  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-3 rounded-2xl border border-rule bg-paper p-3">
        <Avatar name={designer.name} id={designer.id} hue={designer.hue} size={42} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold">{designer.name}</p>
          <p className="truncate text-[12.5px] text-muted">
            {TIER_LABEL[pkg.tier]} · {pkg.title}
          </p>
        </div>
        <div className="flex-none text-right">
          <p className="label">Muddat</p>
          <p className="mt-0.5 text-[13.5px] font-semibold">{dayMonth(due)}</p>
          <p className="font-mono text-[11px] text-muted">{pkg.days} kun</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {pkg.deliverables.map((x) => (
          <Chip key={x} tone="outline">
            ✓ {x}
          </Chip>
        ))}
      </div>

      <div className="flex items-baseline justify-between gap-3 border-t border-rule pt-4">
        <span className="label">Jami</span>
        <span className="display text-[30px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{som(total)}</span>
      </div>

      <EscrowTape milestones={preview} total={total} />

      <p className="rounded-2xl bg-accent-soft px-4 py-3 text-[13px] leading-snug text-accent">
        Pul ish boshlanishidan oldin escrow’ga tushadi va har bosqichni qabul qilganingizda dizaynerga o‘tadi. NDA avtomatik imzolanadi.
      </p>

      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-rule p-3.5 text-[13px]">
        <div>
          <dt className="label">Balans hozir</dt>
          <dd className="mt-1 font-mono text-[13.5px]">{som(balance)}</dd>
        </div>
        <div>
          <dt className="label">Buyurtmadan keyin</dt>
          <dd className={cn("mt-1 font-mono text-[13.5px]", enough ? "text-ink" : "font-semibold text-rose")}>{enough ? som(after) : `−${som(-after)}`}</dd>
        </div>
      </dl>

      {!enough && (
        <p className="rounded-2xl bg-rose-soft px-4 py-3 text-[13px] font-semibold leading-snug text-rose">
          Balans yetarli emas: yana {som(-after)} kerak. Balansni to‘ldiring yoki kichikroq paketni tanlang.
        </p>
      )}
      {!designer.available && enough && (
        <p className="text-[12.5px] text-warn">Dizayner hozir band — ish boshlanishi bir necha kun kechikishi mumkin.</p>
      )}

      <ActionForm action={orderPackage} onSuccess={close} className="grid">
        <input type="hidden" name="designerId" value={designer.id} />
        <input type="hidden" name="packageId" value={pkg.id} />
        {enough ? (
          <SubmitButton size="lg" pendingText="Escrow’ga o‘tkazilmoqda…">
            Buyurtma berish · {somShort(total)}
          </SubmitButton>
        ) : (
          <Button type="button" size="lg" disabled>
            Balans yetarli emas
          </Button>
        )}
      </ActionForm>
    </div>
  );
}

function OrderPackageButton({ pkg, designer, balance, inverted }: { pkg: ServicePackage; designer: DesignerInfo; balance: number; inverted: boolean }) {
  return (
    <Modal
      title="Paketni buyurtma qilish"
      description="Narx va muddat oldindan belgilangan, ariza kutish shart emas"
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className={cn(
            "inline-flex h-11 w-full items-center justify-center rounded-full text-[14px] font-semibold transition hover:opacity-90 active:scale-[.98]",
            inverted ? "bg-sheet text-ink" : "bg-ink text-sheet",
          )}
        >
          Paketni buyurtma qilish
        </button>
      )}
    >
      <OrderForm pkg={pkg} designer={designer} balance={balance} />
    </Modal>
  );
}

export function ServicePackages({
  packages,
  designer,
  mode,
  balance = 0,
}: {
  packages: ServicePackage[];
  designer: DesignerInfo;
  mode: "customer" | "owner" | "visitor";
  balance?: number;
}) {
  const sorted = [...packages].sort((a, b) => PACKAGE_TIERS.indexOf(a.tier) - PACKAGE_TIERS.indexOf(b.tier));
  return (
    <div className="grid gap-4 md:grid-cols-3 md:items-stretch md:gap-3 lg:gap-4">
      {sorted.map((p) => {
        const rec = p.tier === "standart";
        return (
          <article
            key={p.id}
            className={cn(
              "relative flex flex-col rounded-2xl border p-5 sm:p-6",
              rec ? "border-ink bg-ink text-sheet shadow-card md:-my-2 md:py-8" : "border-rule bg-sheet",
            )}
          >
            {rec && (
              <span className="absolute -top-3 left-5 rounded-full bg-rose px-2.5 py-1 text-[11px] font-semibold text-sheet">★ Ko‘p tanlanadi</span>
            )}
            <p className={cn("label", rec && "text-sheet/70!")}>{TIER_LABEL[p.tier]}</p>
            <h3 className="display mt-2 text-[22px] leading-tight">{p.title}</h3>
            <p className="display mt-5 text-[36px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">
              {somShort(p.price).replace(" so‘m", "")}
              <span className={cn("ml-1.5 font-sans text-[14px]", rec ? "text-sheet/70" : "text-muted")}>so‘m</span>
            </p>
            <p className={cn("mt-2 font-mono text-[12px]", rec ? "text-sheet/70" : "text-muted")}>{p.days} kun · 3 bosqichli to‘lov</p>
            <ul className={cn("mt-5 grid gap-2 border-t pt-4 text-[13.5px] leading-snug", rec ? "border-sheet/20" : "border-rule")}>
              {p.deliverables.map((x) => (
                <li key={x} className="flex gap-2">
                  <span aria-hidden className={rec ? "text-sheet/80" : "text-ok"}>
                    ✓
                  </span>
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-6">
              {mode === "customer" ? (
                <OrderPackageButton pkg={p} designer={designer} balance={balance} inverted={rec} />
              ) : mode === "owner" ? (
                <p className={cn("text-[12.5px]", rec ? "text-sheet/70" : "text-muted")}>Narx, muddat va natijalarni «Profilni tahrirlash»da o‘zgartirasiz.</p>
              ) : (
                <p className={cn("text-[12.5px]", rec ? "text-sheet/70" : "text-muted")}>Buyurtmachilar bir bosishda buyurtma qiladi.</p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
