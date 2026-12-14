"use client";

import { useState } from "react";
import type { License } from "@/lib/types";
import { LICENSE_LABEL, licenseRule } from "@/lib/labels";
import { cn, shortHash, som, stamp } from "@/lib/format";
import { buyProduct } from "@/lib/actions/shop";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";

export type OwnedLicense = { license: License; orderId: string; createdAt: string; price: number };

/**
 * License selector + "Sotib olish" (customers pay from their demo balance,
 * designers make a demo payment) and, once bought, the license certificate
 * with the download link and the authorship note.
 */
export function BuyBox({
  productId,
  options,
  owned,
  preorder,
  readyMade = false,
  fileUrl,
  fileName,
  sha256,
  designerName,
  buyerName,
  balance,
}: {
  productId: string;
  options: { license: License; price: number }[];
  owned: OwnedLicense[];
  preorder: boolean;
  /** ready-made garment: nothing to download */
  readyMade?: boolean;
  fileUrl?: string;
  fileName?: string;
  sha256?: string;
  designerName: string;
  buyerName: string;
  /** customer's demo balance (undefined for designers, who have no wallet) */
  balance?: number;
}) {
  const [selected, setSelected] = useState<License | undefined>(options[0]?.license);
  const current = options.find((o) => o.license === selected) ?? options[0];

  return (
    <div className="grid gap-4">
      {owned.map((o) => (
        <div key={o.orderId} className="pattern-paper rise relative overflow-hidden rounded-2xl border border-ok/40 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label text-ok!">✓ Litsenziya guvohnomasi</p>
              <p className="display mt-1.5 text-[26px] leading-tight">{LICENSE_LABEL[o.license]} litsenziya</p>
            </div>
            <span className="grid h-12 w-12 flex-none place-items-center rounded-full border-[1.5px] border-dashed border-ok text-center font-mono text-[8.5px] font-semibold uppercase leading-tight text-ok">
              ANDOZA
              <br />
              muhr
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[11.5px]">
            <div>
              <dt className="text-muted">Buyurtma</dt>
              <dd className="truncate text-ink">{o.orderId.toUpperCase()}</dd>
            </div>
            <div>
              <dt className="text-muted">Sana</dt>
              <dd className="text-ink">{stamp(o.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-muted">Xaridor</dt>
              <dd className="truncate text-ink">{buyerName}</dd>
            </div>
            <div>
              <dt className="text-muted">Narx</dt>
              <dd className="text-ink">{som(o.price)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[12.5px] text-muted">{licenseRule(o.license, readyMade)}</p>
          {fileUrl ? (
            <a
              href={fileUrl}
              download={fileName}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-sheet transition hover:opacity-90"
            >
              ↓ Yuklab olish{fileName ? ` · ${fileName}` : ""}
            </a>
          ) : (
            <p className="mt-4 rounded-xl border border-rule bg-sheet px-3 py-2 text-[12.5px] text-muted">
              {fileName ? (
                <>
                  <span className="font-mono text-ink">{fileName}</span> muhrlangan
                  {sha256 ? ` (SHA-256 ${shortHash(sha256)})` : ""}, lekin brauzer demo nusxasiga sig‘madi. Asl faylni muallif yuboradi.
                </>
              ) : preorder ? (
                "Partiya to‘lgach tikuv boshlanadi, yetkazib berish haqida xabar keladi."
              ) : (
                "Bu demo mahsulotga fayl biriktirilmagan. Fayli bor mahsulotlarda shu yerda «Yuklab olish» chiqadi."
              )}
            </p>
          )}
          <p className="mt-3 text-[12px] text-muted">
            Mualliflik: fayl <b className="font-semibold text-ink">{designerName}</b> nomiga muhrlangan. Litsenziya muallifni o‘zgartirmaydi.
          </p>
        </div>
      ))}

      {current && (
        <ActionForm action={buyProduct} className="grid gap-3">
          <input type="hidden" name="productId" value={productId} />
          <fieldset className="grid gap-2">
            <legend className="label mb-2">{owned.length ? "Boshqa litsenziya" : "Litsenziyani tanlang"}</legend>
            {options.map((o) => {
              const on = current.license === o.license;
              return (
                <label
                  key={o.license}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-2xl border bg-sheet p-4 transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent/40",
                    on ? "border-ink shadow-soft" : "border-rule hover:border-ink/40",
                  )}
                >
                  <input
                    id={`license-${o.license}`}
                    type="radio"
                    name="license"
                    value={o.license}
                    checked={on}
                    onChange={() => setSelected(o.license)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn("mt-1 grid h-4 w-4 flex-none place-items-center rounded-full border", on ? "border-ink" : "border-rule")}
                  >
                    {on && <span className="h-2 w-2 rounded-full bg-ink" />}
                  </span>
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="text-[15px] font-semibold">{LICENSE_LABEL[o.license]}</span>
                      <span className="font-mono text-[13.5px] font-semibold [font-variant-numeric:tabular-nums]">{som(o.price)}</span>
                    </span>
                    <span className="text-[12.5px] leading-snug text-muted">{licenseRule(o.license, readyMade)}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>
          <SubmitButton size="lg" className="w-full" pendingText="Rasmiylashtirilmoqda…">
            {preorder ? "Oldindan buyurtma" : "Sotib olish"} · {som(current.price)}
          </SubmitButton>
          <p className="text-center text-[12px] text-muted">
            {balance !== undefined ? `Narx demo balansingizdan yechiladi (balans: ${som(balance)}).` : "Demo: haqiqiy to‘lov olinmaydi."}{" "}
            {readyMade ? "Buyurtma guvohnomasi" : fileUrl || fileName ? "Guvohnoma va fayl" : "Guvohnoma"} shu yerda paydo bo‘ladi.
          </p>
        </ActionForm>
      )}
    </div>
  );
}
