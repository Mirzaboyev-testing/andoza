"use client";

import { useId, useState } from "react";
import { cn, som } from "@/lib/format";
import { AUTO_RELEASE_HOURS, CUSTOMER_FEE_PCT, REDUCED_FEE_PCT, REVENUE_STREAMS, STANDARD_FEE_PCT, splitPayout } from "@/lib/rules";
import { Chip } from "@/components/ui/primitives";
import { Wrap } from "./sections";

// "Kim qancha to‘laydi": customers are free, the designer pays a commission only
// when money actually reaches them (Upwork model). Numbers come from lib/rules.ts.

const STEPS = [1_000_000, 3_000_000, 5_000_000, 8_500_000, 12_000_000, 20_000_000];

export function Pricing() {
  const id = useId();
  const [i, setI] = useState(3);
  const deal = STEPS[i] ?? 8_500_000;
  const std = splitPayout(deal, STANDARD_FEE_PCT);
  const low = splitPayout(deal, REDUCED_FEE_PCT);

  return (
    <section id="narxlar" className="scroll-mt-16">
      <Wrap className="py-16 sm:py-24">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-14">
          <div>
            <p className="label text-accent!">Narxlar</p>
            <h2 className="display mt-3 text-[40px] leading-[1.02] sm:text-[56px]">
              Buyurtmachi uchun <em className="font-normal">bepul</em>. Dizayner pul olgandagina to‘laydi.
            </h2>
          </div>
          <p className="max-w-lg text-[15.5px] leading-relaxed text-muted">
            Kompaniya, butik yoki to‘y libosi buyurtmachisi platformaga hech narsa to‘lamaydi. ANDOZA har bosqich puli dizaynerga o‘tganda undan kichik
            komissiya ushlab qoladi. Dizayner pul ko‘rmasa, biz ham ko‘rmaymiz.
          </p>
        </div>

        <div className="mt-10 grid gap-3 md:grid-cols-2">
          <article className="grid content-start gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="label">Buyurtmachi</p>
              <Chip tone="ok">Bepul</Chip>
            </div>
            <p className="display text-[64px] leading-none [font-variant-numeric:lining-nums]">{CUSTOMER_FEE_PCT}%</p>
            <ul className="grid gap-2 text-[14.5px] leading-snug">
              {[
                "Buyurtma joylash va AI bilan to‘ldirish",
                "Arizalarni ko‘rish, saralash, yonma-yon solishtirish",
                "Escrow’ga aynan kelishilgan summa, ustiga hech narsa qo‘shilmaydi",
                "Dizayner profili, ishlari va sharhlari ochiq",
              ].map((t) => (
                <li key={t} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">
                  <span aria-hidden className="text-ok">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </article>

          <article className="grid content-start gap-4 rounded-2xl border border-ink/25 bg-sheet p-5 shadow-soft sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="label">Dizayner</p>
              <Chip tone="accent">Faqat to‘lov o‘tganda</Chip>
            </div>
            <p className="display text-[64px] leading-none [font-variant-numeric:lining-nums]">
              {STANDARD_FEE_PCT}%<span className="ml-3 align-middle text-[28px] text-muted">yoki {REDUCED_FEE_PCT}%</span>
            </p>
            <ul className="grid gap-2 text-[14.5px] leading-snug">
              {[
                "Profil, portfolio va ariza yuborish bepul",
                `${STANDARD_FEE_PCT}%: har bosqich puli dizaynerga o‘tganda ushlanadi`,
                `${REDUCED_FEE_PCT}%: takroriy mijoz bilan, talaba va junior uchun`,
                `Pul escrow’da kafolatlangan; topshirilgan bosqichga ${AUTO_RELEASE_HOURS} soatda javob bo‘lmasa, avtomatik o‘tadi`,
              ].map((t) => (
                <li key={t} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2">
                  <span aria-hidden className="text-accent">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* worked example */}
        <div className="mt-3 grid gap-5 rounded-2xl border border-rule bg-paper p-5 sm:p-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-10">
          <div className="grid gap-3">
            <label htmlFor={id} className="label">
              Misol: bitim summasi
            </label>
            <p className="display text-[34px] leading-none [font-variant-numeric:lining-nums] sm:text-[40px]">{som(deal)}</p>
            <input
              id={id}
              type="range"
              min={0}
              max={STEPS.length - 1}
              step={1}
              value={i}
              onChange={(e) => setI(Number(e.target.value))}
              aria-valuetext={som(deal)}
              className="w-full accent-[var(--accent)]"
            />
          </div>
          <dl className="grid gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-3">
            <Cell term="Buyurtmachi to‘laydi" value={som(deal)} note="0% xizmat haqi" />
            <Cell term={`Dizaynerga, ${STANDARD_FEE_PCT}%`} value={som(std.net)} note={`ANDOZA: ${som(std.fee)}`} />
            <Cell term={`Dizaynerga, ${REDUCED_FEE_PCT}%`} value={som(low.net)} note={`ANDOZA: ${som(low.fee)}`} strong />
          </dl>
        </div>

        {/* other revenue lines */}
        <div className="mt-12">
          <p className="label">Daromad yo‘llari</p>
          <p className="display mt-2 text-[26px] leading-tight sm:text-[30px]">Hammasi buyurtmachiga tegmaydi</p>
          <ul className="mt-5 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-5">
            {REVENUE_STREAMS.map((r) => (
              <li key={r.title} className="grid content-start gap-2 bg-sheet p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-[15px] font-semibold">{r.title}</b>
                  <Chip tone={r.live ? "ok" : "default"} className="h-6 text-[11.5px]">
                    {r.live ? "Ishlaydi" : "Keyingi bosqich"}
                  </Chip>
                </div>
                <p className="display text-[22px] leading-tight [font-variant-numeric:lining-nums] lg:text-[19px] xl:text-[22px]">{r.price}</p>
                <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">{r.who}</p>
                <p className="text-[13.5px] leading-relaxed text-muted">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Wrap>
    </section>
  );
}

function Cell({ term, value, note, strong = false }: { term: string; value: string; note: string; strong?: boolean }) {
  return (
    <div className={cn("grid gap-1 p-4", strong ? "bg-sheet" : "bg-paper")}>
      <dt className="text-[12.5px] text-muted">{term}</dt>
      <dd className="text-[17px] font-semibold [font-variant-numeric:tabular-nums]">{value}</dd>
      <dd className="font-mono text-[11px] text-muted">{note}</dd>
    </div>
  );
}
