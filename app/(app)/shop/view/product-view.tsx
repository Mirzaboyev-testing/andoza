"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDB } from "@/lib/db";
import { useUser } from "@/lib/session";
import { getDesigner } from "@/lib/queries";
import { LICENSE_LABEL, PRODUCT_TYPE_LABEL, SKILL_LABEL } from "@/lib/labels";
import { dateUz, daysLeft, shortHash, som, somShort, stamp, timeAgo } from "@/lib/format";
import { SHOP_FEE_PCT, splitPayout } from "@/lib/rules";
import type { ArtVariant, Product, ProductType, StageType } from "@/lib/types";
import { Art, StageThumb } from "@/components/art/art";
import { Avatar, Chip } from "@/components/ui/primitives";
import { NotFoundView } from "@/components/ui/page-states";
import { ProductVisual } from "@/components/shop/product-visual";
import { PreorderMeter, ProductCard, fromPrice, licensesOf, ratingText } from "@/components/shop/product-card";
import { BuyBox } from "@/components/shop/buy-box";
import { pageTitle } from "@/lib/env";

type Detail = { stage?: StageType; art?: ArtVariant; label: string; sub: string };
const DETAILS: Record<ProductType, [Detail, Detail]> = {
  andoza: [
    { stage: "pattern", label: "Andoza bo‘laklari", sub: "1:1 · DXF" },
    { art: "linen", label: "Tavsiya mato", sub: "Zig‘ir, paxta" },
  ],
  print: [
    { art: "ikat", label: "Rapport", sub: "Seamless" },
    { art: "silk", label: "Shoyida namuna", sub: "Bosma" },
  ],
  "techpack-shablon": [
    { stage: "techpack", label: "O‘lcham jadvali", sub: "XLSX" },
    { stage: "flat", label: "Texnik chizma", sub: "PDF" },
  ],
  kapsula: [
    { art: "look", label: "Lookbook", sub: "SS27" },
    { art: "ikat", label: "Mato", sub: "Atlas" },
  ],
  "3d": [
    { stage: "sample", label: "3D namuna", sub: "Avatar" },
    { art: "denim", label: "Rang varianti", sub: "4 ta" },
  ],
};

export function ProductView() {
  const user = useUser();
  const id = useSearchParams().get("id") ?? "";
  const db = useDB();
  const p = db.products.find((x) => x.id === id);
  if (!p) return <NotFoundView title="Mahsulot topilmadi" text="Havola eskirgan yoki mahsulot do‘kondan olingan." href="/shop" cta="Do‘konga" />;

  const designer = getDesigner(p.designerId, db);
  const author = designer?.user ?? db.users.find((u) => u.id === p.designerId);
  const users = new Map(db.users.map((u) => [u.id, u]));
  const isOwner = p.designerId === user.id;
  const owned = db.orders
    .filter((o) => o.productId === p.id && o.buyerId === user.id)
    .map((o) => ({ license: o.license, orderId: o.id, createdAt: o.createdAt, price: o.price }));
  // an ended pre-order takes no more orders (buyers still see their certificates)
  const preorderEnded = Boolean(p.preorder && daysLeft(p.preorder.endsAt) <= 0);
  const options = p.exclusiveSold || preorderEnded
    ? []
    : licensesOf(p)
        .filter((l) => !owned.some((o) => o.license === l))
        .map((l) => ({ license: l, price: p.prices[l] ?? 0 }));
  const orders = db.orders.filter((o) => o.productId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // what reached the seller: price minus the platform's shop share (old orders have no stored fee)
  const sellerNet = orders.reduce((s, o) => s + o.price - (o.fee ?? splitPayout(o.price, SHOP_FEE_PCT).fee), 0);
  const company = user.role === "company" ? db.companies.find((c) => c.userId === user.id) : undefined;

  const live = (x: Product) => !x.exclusiveSold && x.id !== p.id;
  const more = db.products.filter((x) => live(x) && x.designerId === p.designerId).slice(0, 3);
  const similar = db.products
    .filter((x) => live(x) && x.designerId !== p.designerId && x.type === p.type)
    .concat(db.products.filter((x) => live(x) && x.designerId !== p.designerId && x.type !== p.type).sort((a, b) => b.sales - a.sales))
    .slice(0, 3);

  return (
    <div className="rise">
      <title>{pageTitle(p.title)}</title>
      <nav aria-label="Yo‘l" className="mb-5 flex min-w-0 items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted">
        <Link href="/shop" className="hover:text-ink">
          Do‘kon
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/shop?type=${p.type}`} className="hover:text-ink">
          {PRODUCT_TYPE_LABEL[p.type]}
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink">{p.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-10">
        {/* gallery */}
        <section aria-label="Galereya" className="grid content-start gap-3">
          <div className="group relative overflow-hidden rounded-3xl border border-rule">
            <ProductVisual type={p.type} cover={p.cover} seed={p.id} src={p.photo} className="aspect-[5/4]" />
            <span className="absolute left-3 top-3 z-10 rounded-full bg-sheet/90 px-3 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink backdrop-blur">
              {PRODUCT_TYPE_LABEL[p.type]}
            </span>
            {p.exclusiveSold && (
              <span className="absolute right-3 top-3 z-10 rounded-full bg-ink px-3 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-sheet">
                Eksklyuziv sotilgan
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {DETAILS[p.type].map((d) => (
              <figure key={d.label} className="m-0 grid gap-2">
                {d.stage ? (
                  <StageThumb type={d.stage} className="aspect-[4/3] w-full rounded-2xl!" />
                ) : (
                  <Art variant={d.art ?? "linen"} className="aspect-[4/3] rounded-2xl border border-rule" />
                )}
                <figcaption className="flex items-baseline justify-between gap-2 px-0.5 text-[12.5px]">
                  <span className="truncate font-semibold">{d.label}</span>
                  <span className="flex-none font-mono text-[11px] text-muted">{d.sub}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* details */}
        <section className="grid content-start gap-6 lg:sticky lg:top-24 lg:self-start">
          <div>
            <p className="label text-accent!">
              {PRODUCT_TYPE_LABEL[p.type]} · {p.formats.join(" · ")}
            </p>
            <h1 className="display mt-2 text-[38px] leading-[1.02] sm:text-[48px]">{p.title}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="display text-[26px] leading-none [font-variant-numeric:lining-nums]">{fromPrice(p)}</span>
              <span className="text-[13px] text-muted">
                <span className="text-ink">{ratingText(p)}</span> · {p.sales} sotuv · {dateUz(p.createdAt)}
              </span>
            </div>
          </div>

          {author && (
            <Link href={`/designers/view?slug=${author.slug}`} className="lift flex items-center gap-3 rounded-2xl border border-rule bg-sheet p-3.5">
              <Avatar name={author.name} id={author.id} hue={author.hue} size={46} />
              <span className="min-w-0 flex-1">
                <span className="label block">Muallif</span>
                <span className="display block truncate text-[19px] leading-tight">{author.name}</span>
                <span className="block truncate text-[12.5px] text-muted">{designer?.profile.title ?? author.city}</span>
              </span>
              <span className="hidden flex-wrap justify-end gap-1.5 sm:flex">
                {designer?.profile.verifiedSkills.slice(0, 2).map((s) => (
                  <Chip key={s} tone="ok">
                    ✓ {SKILL_LABEL[s]}
                  </Chip>
                ))}
              </span>
            </Link>
          )}

          <p className="text-[15px] leading-relaxed">{p.description}</p>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-rule bg-rule text-[13px]">
            {[
              ["Formatlar", p.formats.join(" · ")],
              ["O‘lchamlar", p.sizes ?? "—"],
              ["Litsenziyalar", licensesOf(p).map((l) => LICENSE_LABEL[l]).join(" · ")],
              ["Fayl", p.fileName ? `✓ ${p.fileName}` : p.formats.includes("Tayyor kiyim") ? "Yo‘q, tayyor kiyim" : "Demo: fayl biriktirilmagan"],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0 bg-sheet px-4 py-3">
                <dt className="label">{k}</dt>
                <dd className="mt-1 truncate font-mono text-[12.5px] text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          {p.preorder && (
            <div className="rounded-2xl bg-rose-soft p-4">
              <p className="mb-2.5 text-[13.5px] font-semibold text-rose">Oldindan buyurtma · partiya to‘lgach tikiladi</p>
              <PreorderMeter p={p} />
            </div>
          )}

          {isOwner ? (
            <div className="grid gap-4">
              <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-rule bg-rule">
                {[
                  ["Sotuvlar", String(p.sales)],
                  [`Sizga (${SHOP_FEE_PCT}% ulushdan keyin)`, sellerNet ? somShort(sellerNet).replace(" so‘m", "") : "0"],
                  ["Reyting", p.rating ? p.rating.toString().replace(".", ",") : "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex flex-col justify-between bg-sheet p-4">
                    <p className="label">{k}</p>
                    <p className="display mt-1.5 text-[28px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{v}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-rule bg-sheet">
                <div className="flex items-baseline justify-between border-b border-rule px-4 py-3">
                  <p className="font-semibold">So‘nggi xaridlar</p>
                  <span className="font-mono text-[11.5px] text-muted">{orders.length} ta</span>
                </div>
                {orders.length ? (
                  <ul className="divide-y divide-rule">
                    {orders.slice(0, 6).map((o) => {
                      const b = users.get(o.buyerId);
                      return (
                        <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                          <Avatar name={b?.name ?? "?"} id={b?.id} hue={b?.hue} size={32} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold">{b?.name ?? "Xaridor"}</span>
                            <span className="block font-mono text-[11px] text-muted">{timeAgo(o.createdAt)}</span>
                          </span>
                          <Chip tone={o.license === "eksklyuziv" ? "ink" : "outline"}>{LICENSE_LABEL[o.license]}</Chip>
                          <span className="hidden font-mono text-[12.5px] sm:inline">{som(o.price)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-4 py-5 text-[13.5px] text-muted">Platforma orqali xarid bo‘lganda shu yerda ko‘rinadi.</p>
                )}
              </div>
              <p className="text-[12.5px] text-muted">Bu sizning mahsulotingiz. Xaridorlar yuqoridagi litsenziyalardan birini tanlaydi.</p>
            </div>
          ) : (
            <>
              {(owned.length > 0 || options.length > 0) && (
                <BuyBox
                  productId={p.id}
                  options={options}
                  owned={owned}
                  preorder={Boolean(p.preorder)}
                  readyMade={p.formats.includes("Tayyor kiyim")}
                  fileUrl={p.fileUrl}
                  fileName={p.fileName}
                  sha256={p.sha256}
                  designerName={author?.name ?? "Dizayner"}
                  buyerName={user.name}
                  balance={company?.balance}
                />
              )}
              {preorderEnded && !p.exclusiveSold && (
                <div className="pattern-paper rounded-2xl border border-dashed border-rule p-5 text-center">
                  <p className="display text-[22px]">Oldindan buyurtma muddati tugagan</p>
                  <p className="mt-1.5 text-[13.5px] text-muted">Bu partiyaga buyurtma endi qabul qilinmaydi. Muallifning boshqa ishlarini ko‘ring.</p>
                </div>
              )}
              {p.exclusiveSold && !owned.some((o) => o.license === "eksklyuziv") && (
                <div className="pattern-paper rounded-2xl border border-dashed border-rule p-5 text-center">
                  <p className="display text-[22px]">Eksklyuziv huquq sotilgan</p>
                  <p className="mt-1.5 text-[13.5px] text-muted">Bu dizayn endi boshqa xaridorga sotilmaydi. Muallifning boshqa ishlarini ko‘ring.</p>
                </div>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-full border border-rule bg-sheet px-4 py-2.5 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-hidden /> Mualliflik muhri
            </span>
            <span className="font-mono">{stamp(p.createdAt)}</span>
            <span className="truncate">{author?.name}</span>
            {p.sha256 && <span className="font-mono">SHA-256 {shortHash(p.sha256)}</span>}
          </div>
        </section>
      </div>

      {more.length > 0 && (
        <section className="mt-16">
          <div className="mb-5 flex items-baseline justify-between gap-3 border-t border-ink/80 pt-5">
            <h2 className="display text-[26px] leading-tight sm:text-[30px]">
              {author?.name.split(" ")[0]}dan <em className="font-normal">yana</em>
            </h2>
            {author && (
              <Link href={`/designers/view?slug=${author.slug}`} className="text-[13.5px] font-semibold text-accent">
                Profil →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-3">
            {more.map((x) => (
              <ProductCard key={x.id} p={x} designer={users.get(x.designerId)} />
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="mt-14">
          <div className="mb-5 flex items-baseline justify-between gap-3 border-t border-ink/80 pt-5">
            <h2 className="display text-[26px] leading-tight sm:text-[30px]">
              Sizga <em className="font-normal">yoqishi mumkin</em>
            </h2>
            <Link href="/shop" className="text-[13.5px] font-semibold text-accent">
              Do‘kon →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-3">
            {similar.map((x) => (
              <ProductCard key={x.id} p={x} designer={users.get(x.designerId)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
