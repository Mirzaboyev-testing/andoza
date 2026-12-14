"use client";

import { useState } from "react";
import type { ArtVariant, License, ProductType } from "@/lib/types";
import { LICENSE_LABEL, LICENSE_RULE, PRODUCT_TYPE_LABEL } from "@/lib/labels";
import { cn, som, somShort } from "@/lib/format";
import { SHOP_FEE_PCT, splitPayout } from "@/lib/rules";
import { createProduct } from "@/lib/actions/shop";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Art } from "@/components/art/art";
import { inputClass } from "@/components/ui/primitives";
import { ProductVisual } from "./product-visual";

const TYPES = Object.keys(PRODUCT_TYPE_LABEL) as ProductType[];
const LICENSES: License[] = ["shaxsiy", "tijorat", "eksklyuziv"];
const FORMATS = ["PDF", "DXF", "AI", "SVG", "PNG", "TIFF", "XLSX", "ZPRJ", "OBJ", "DST", "Tayyor kiyim"];
const DEFAULT_FORMATS: Record<ProductType, string[]> = {
  andoza: ["PDF", "DXF"],
  print: ["PNG", "TIFF"],
  "techpack-shablon": ["XLSX", "PDF"],
  kapsula: ["Tayyor kiyim"],
  "3d": ["ZPRJ", "OBJ"],
};
const COVERS: { v: ArtVariant; name: string }[] = [
  { v: "paper", name: "Andoza qog‘ozi" },
  { v: "ikat", name: "Atlas" },
  { v: "silk", name: "Shoyi" },
  { v: "denim", name: "Denim" },
  { v: "knit", name: "Trikotaj" },
  { v: "linen", name: "Zig‘ir" },
  { v: "pleat", name: "Plisse" },
  { v: "weave", name: "To‘qima" },
  { v: "studio", name: "Studiya" },
  { v: "ikatDress", name: "Atlas ko‘ylak" },
  { v: "trio", name: "Kapsula" },
  { v: "look", name: "Lookbook" },
];

const digits = (s: string) => s.replace(/\D/g, "").slice(0, 10);
const FEE_EXAMPLE = 120_000;
const PRICE_HINT = `Bo‘sh qoldirilgan litsenziya taklif qilinmaydi. Kamida bittasini to‘ldiring. Har sotuvdan ANDOZA ${SHOP_FEE_PCT}% ulush oladi: ${som(FEE_EXAMPLE)}lik sotuvdan sizga ${som(splitPayout(FEE_EXAMPLE, SHOP_FEE_PCT).net)}.`;
const grouped = (s: string) => (s ? Number(s).toLocaleString("ru-RU").replace(/\s/g, " ") : "");

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-mono text-[11px] text-muted">{n}</span>
        <h2 className="display text-[22px] leading-tight">{title}</h2>
      </div>
      {hint && <p className="-mt-2 mb-4 text-[13px] text-muted">{hint}</p>}
      {/* @container: rows below follow the card's width (narrow form column at 1024–1279 px) */}
      <div className="@container grid gap-4">{children}</div>
    </section>
  );
}

export function NewProductForm({ designerName, tomorrow }: { designerName: string; tomorrow: string }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProductType>("andoza");
  const [cover, setCover] = useState<ArtVariant>("paper");
  const [formats, setFormats] = useState<string[]>(DEFAULT_FORMATS.andoza);
  const [sizes, setSizes] = useState("");
  const [prices, setPrices] = useState<Record<License, string>>({ shaxsiy: "", tijorat: "", eksklyuziv: "" });
  const [preorder, setPreorder] = useState(false);
  const [fileName, setFileName] = useState("");
  // controlled so a server-side validation error (React resets uncontrolled fields) loses nothing
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("100");
  const [endsAt, setEndsAt] = useState("");

  const offered = LICENSES.filter((l) => Number(prices[l]) > 0);
  const min = offered.length ? Math.min(...offered.map((l) => Number(prices[l]))) : 0;

  const pickType = (t: ProductType) => {
    setType(t);
    setFormats(DEFAULT_FORMATS[t]);
    if (t === "kapsula") setPreorder(true);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_330px]">
      <ActionForm action={createProduct} className="grid min-w-0 gap-5">
        <Section n="01" title="Asosiy">
          <div className="grid gap-1.5">
            <label htmlFor="p-title" className="label">
              Nomi
            </label>
            <input
              id="p-title"
              name="title"
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan, Oversize palto andozasi"
              className={inputClass}
            />
          </div>
          <fieldset className="grid gap-2">
            <legend className="label mb-1.5">Turi</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <label
                  key={t}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent/40",
                    type === t ? "bg-ink text-sheet" : "border border-rule bg-paper text-ink hover:border-ink/40",
                  )}
                >
                  <input id={`p-type-${t}`} type="radio" name="type" value={t} checked={type === t} onChange={() => pickType(t)} className="sr-only" />
                  {PRODUCT_TYPE_LABEL[t]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-1.5">
            <label htmlFor="p-desc" className="label">
              Tavsif
            </label>
            <textarea
              id="p-desc"
              name="description"
              required
              minLength={10}
              rows={4}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Siluet, nimalar kiradi, kim uchun. Masalan: tushgan yelka, 2 xil yeng, tikuv qo‘llanmasi bilan."
              className={cn(inputClass, "resize-y")}
            />
          </div>
        </Section>

        <Section n="02" title="Fayl va format" hint="Fayl xariddan so‘ng asl holida ochiladi va yuklanganda SHA-256 bilan muhrlanadi. 400 KB dan katta fayl demo’da faqat nomi va muhri bilan saqlanadi.">
          <fieldset className="grid gap-2">
            <legend className="label mb-1.5">Formatlar</legend>
            <div className="flex flex-wrap gap-2">
              {FORMATS.map((f) => {
                const on = formats.includes(f);
                return (
                  <label
                    key={f}
                    className={cn(
                      "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[12px] transition has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-accent/40",
                      on ? "bg-accent-soft font-semibold text-accent" : "border border-rule text-muted hover:text-ink",
                    )}
                  >
                    <input
                      id={`p-fmt-${f.replace(/\s/g, "-")}`}
                      type="checkbox"
                      name="formats"
                      value={f}
                      checked={on}
                      onChange={() => setFormats((xs) => (on ? xs.filter((x) => x !== f) : [...xs, f]))}
                      className="sr-only"
                    />
                    {on && <span aria-hidden>✓</span>}
                    {f}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="p-sizes" className="label">
                O‘lchamlar
              </label>
              <input
                id="p-sizes"
                name="sizes"
                value={sizes}
                onChange={(e) => setSizes(e.target.value)}
                placeholder="XS–XL yoki 92–116"
                className={inputClass}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="p-file" className="label">
                Fayl (ixtiyoriy, 10 MB gacha)
              </label>
              <input
                id="p-file"
                name="file"
                type="file"
                accept=".pdf,.dxf,.ai,.svg,.png,.jpg,.jpeg,.tif,.tiff,.xlsx,.zprj,.obj,.dst,.zip"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
                className="block w-full min-w-0 rounded-xl border border-dashed border-rule bg-paper px-2 py-2 text-[13px] text-muted file:mr-3 file:h-8 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-3.5 file:text-[12.5px] file:font-semibold file:text-sheet"
              />
            </div>
          </div>
        </Section>

        <Section n="03" title="Litsenziya narxlari" hint={PRICE_HINT}>
          {LICENSES.map((l) => (
            <div key={l} className="grid gap-2 rounded-xl border border-rule bg-paper p-3.5 @md:grid-cols-[minmax(0,1fr)_200px] @md:items-center @md:gap-4">
              <div className="min-w-0">
                <label htmlFor={`p-price-${l}`} className="text-[14.5px] font-semibold">
                  {LICENSE_LABEL[l]}
                </label>
                <p className="text-[12.5px] leading-snug text-muted">{LICENSE_RULE[l]}</p>
              </div>
              <div className="relative">
                <input
                  id={`p-price-${l}`}
                  name={`price_${l}`}
                  inputMode="numeric"
                  autoComplete="off"
                  value={grouped(prices[l])}
                  onChange={(e) => setPrices((p) => ({ ...p, [l]: digits(e.target.value) }))}
                  placeholder={l === "shaxsiy" ? "120 000" : l === "tijorat" ? "900 000" : "—"}
                  className={cn(inputClass, "bg-sheet pr-14 text-right font-mono [font-variant-numeric:tabular-nums]")}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[12.5px] text-muted">so‘m</span>
              </div>
            </div>
          ))}
        </Section>

        <Section n="04" title="Muqova" hint="Rasm o‘rniga mato tanlang. Do‘konda mahsulot turiga mos predmet bilan ko‘rinadi.">
          <fieldset>
            <legend className="sr-only">Muqova</legend>
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {COVERS.map((c) => (
                <label key={c.v} className="group grid cursor-pointer gap-1.5">
                  <input id={`p-cover-${c.v}`} type="radio" name="cover" value={c.v} checked={cover === c.v} onChange={() => setCover(c.v)} className="peer sr-only" />
                  <Art
                    variant={c.v}
                    className={cn(
                      "aspect-square rounded-xl ring-offset-2 ring-offset-sheet transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent",
                      cover === c.v ? "ring-2 ring-ink" : "opacity-85 group-hover:opacity-100",
                    )}
                  />
                  <span className={cn("truncate text-center text-[11px]", cover === c.v ? "font-semibold text-ink" : "text-muted")}>{c.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section n="05" title="Oldindan buyurtma">
          <label htmlFor="p-preorder" className="flex cursor-pointer items-start justify-between gap-4">
            <span className="min-w-0">
              <span className="block text-[14.5px] font-semibold">Partiya to‘lgach tikish</span>
              <span className="block text-[12.5px] text-muted">Kapsula va cheklangan partiyalar uchun: maqsad soniga yetganda ishlab chiqarish boshlanadi.</span>
            </span>
            <input id="p-preorder" name="preorder" type="checkbox" checked={preorder} onChange={(e) => setPreorder(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden
              className={cn(
                "relative mt-0.5 h-6 w-11 flex-none rounded-full transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40",
                preorder ? "bg-ink" : "bg-rule",
              )}
            >
              <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-sheet shadow-soft transition-all", preorder ? "left-[22px]" : "left-0.5")} />
            </span>
          </label>
          {preorder && (
            <div className="rise grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor="p-target" className="label">
                  Maqsad, dona
                </label>
                <input id="p-target" name="target" type="number" min={1} max={100000} required value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass} />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="p-ends" className="label">
                  Tugash sanasi
                </label>
                <input id="p-ends" name="endsAt" type="date" min={tomorrow} required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputClass} />
              </div>
            </div>
          )}
        </Section>

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-muted">Qo‘shilgach mahsulot darhol do‘konda ko‘rinadi.</p>
          <SubmitButton size="lg" pendingText="Qo‘shilmoqda…">
            Do‘konga qo‘shish
          </SubmitButton>
        </div>
      </ActionForm>

      {/* live preview */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 grid gap-4">
          <p className="label">Do‘konda shunday ko‘rinadi</p>
          <div>
            <div className="relative overflow-hidden rounded-2xl border border-rule">
              <ProductVisual type={type} cover={cover} className="aspect-[5/4]" />
              <span className="absolute left-3 top-3 z-10 rounded-full bg-sheet/90 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink backdrop-blur">
                {PRODUCT_TYPE_LABEL[type]}
              </span>
              {preorder && (
                <span className="absolute bottom-3 left-3 z-10 rounded-full bg-rose px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-sheet">
                  ● Oldindan
                </span>
              )}
            </div>
            <div className="grid gap-1 px-0.5 pt-3">
              <p className="label truncate">{offered.length ? offered.map((l) => LICENSE_LABEL[l]).join(" · ") : "Litsenziya tanlanmagan"}</p>
              <p className={cn("display line-clamp-2 text-[22px] leading-[1.15]", !title && "text-muted")}>{title || "Mahsulot nomi"}</p>
              <p className="truncate font-mono text-[11px] text-muted">{[formats.join(" · "), sizes, designerName].filter(Boolean).join(" · ")}</p>
              <p className="mt-1.5 text-[15px] font-semibold">{min ? `${somShort(min)}dan` : "Narx kiritilmagan"}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-rule bg-sheet p-4 text-[12.5px] text-muted">
            <p className="flex items-center gap-1.5 font-semibold text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-hidden /> Mualliflik muhri
            </p>
            <p className="mt-1.5">
              {fileName ? (
                <>
                  <span className="font-mono text-ink">{fileName}</span> saqlanganda xeshlanadi va {designerName} nomiga yoziladi.
                </>
              ) : (
                <>Fayl yuklasangiz, u xeshlanadi va {designerName} nomiga muhrlanadi. Nusxa ko‘chirilsa ham muallif isbotlanadi.</>
              )}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
