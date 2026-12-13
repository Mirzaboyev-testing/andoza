"use client";

import { useState } from "react";
import { cn, som } from "@/lib/format";
import { CUSTOMER_FEE_PCT, FEE_REASON_LABEL, splitPayout, type FeeReason } from "@/lib/rules";
import { Field, inputClass } from "@/components/ui/primitives";

// Price + days fields of the "Ariza yuborish" form, with a live commission preview:
// the customer pays exactly the price; ANDOZA keeps N% from each payout to the designer.

const nf = (n: number) => n.toLocaleString("ru-RU").replace(/[  ]/g, " ");
const digits = (s: string) => {
  const raw = s.replace(/\D/g, "");
  return raw ? Number(raw) : 0;
};

export function ProposalPriceFields({
  defaultPrice,
  defaultDays,
  fee,
}: {
  defaultPrice: number;
  defaultDays: number;
  fee: { pct: number; reason: FeeReason };
}) {
  const [price, setPrice] = useState(defaultPrice);
  const valid = price >= 100_000;
  const { fee: cut, net } = splitPayout(price, fee.pct);

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-3">
        <Field label="Narx, so‘m">
          <input
            id="proposal-price"
            name="price"
            inputMode="numeric"
            autoComplete="off"
            required
            defaultValue={nf(defaultPrice)}
            onChange={(e) => setPrice(digits(e.currentTarget.value))}
            aria-describedby="proposal-fee"
            className={cn(inputClass, "font-mono")}
          />
        </Field>
        <Field label="Muddat, kun">
          <input id="proposal-days" name="days" type="number" min={1} max={365} required defaultValue={defaultDays} className={cn(inputClass, "font-mono")} />
        </Field>
      </div>

      <div id="proposal-fee" aria-live="polite" className="rounded-2xl border border-rule bg-paper p-3.5">
        <dl className="grid gap-1.5 text-[13px]">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0 text-muted">Buyurtmachi to‘laydi</dt>
            <dd className="flex-none font-mono text-[12.5px] [font-variant-numeric:tabular-nums]">{valid ? som(price) : "—"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0">
              <span className="text-muted">ANDOZA komissiyasi {fee.pct}%</span>{" "}
              <span className="text-[11.5px] text-muted">({FEE_REASON_LABEL[fee.reason]})</span>
            </dt>
            <dd className="flex-none font-mono text-[12.5px] text-muted [font-variant-numeric:tabular-nums]">{valid ? `− ${som(cut)}` : "—"}</dd>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-3 border-t border-dashed border-rule pt-2">
            <dt className="min-w-0 font-semibold">Qo‘lingizga tegadi</dt>
            <dd className="flex-none font-mono text-[14px] font-semibold text-ok [font-variant-numeric:tabular-nums]">{valid ? som(net) : "—"}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[12px] leading-snug text-muted">
          Buyurtmachi ustiga hech narsa to‘lamaydi (xizmat haqi {CUSTOMER_FEE_PCT}%). Komissiya faqat har bosqich puli sizga o‘tganda ushlanadi.
        </p>
      </div>
    </>
  );
}
