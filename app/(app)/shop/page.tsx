import type { Metadata } from "next";
import Link from "next/link";
import { readDB } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { LICENSE_LABEL, LICENSE_RULE, PRODUCT_TYPE_LABEL } from "@/lib/labels";
import { cn, daysLeft, somShort } from "@/lib/format";
import type { License, Product, ProductType } from "@/lib/types";
import { ButtonLink, Chip, Empty, SectionHead } from "@/components/ui/primitives";
import { ProductVisual } from "@/components/shop/product-visual";
import { LICENSE_ORDER, ProductCard, fromPrice, minPrice, ratingText } from "@/components/shop/product-card";
import { ShopSearch } from "@/components/shop/shop-search";

export const metadata: Metadata = { title: "Do‘kon" };

const TYPES: { key: "all" | ProductType; label: string }[] = [
  { key: "all", label: "Hammasi" },
  { key: "andoza", label: "Andozalar" },
  { key: "print", label: "Printlar" },
  { key: "techpack-shablon", label: "Tech pack shablon" },
  { key: "kapsula", label: "Kapsula" },
  { key: "3d", label: "3D" },
];
const SORTS = [
  { key: "popular", label: "Mashhur" },
  { key: "new", label: "Yangi" },
  { key: "cheap", label: "Arzon" },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

const norm = (s: string) => s.toLowerCase().replace(/[‘’ʻʼ'`]/g, "'");
const onPhoto = { color: "#fff" };

function shopHref(q: string, type: string, sort: string) {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (type !== "all") sp.set("type", type);
  if (sort !== "popular") sp.set("sort", sort);
  const qs = sp.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

export default async function ShopPage(props: PageProps<"/shop">) {
  const user = await requireUser();
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const type = TYPES.find((t) => t.key === sp.type)?.key ?? "all";
  const sort: SortKey = SORTS.find((s) => s.key === sp.sort)?.key ?? "popular";

  const db = readDB();
  const users = new Map(db.users.map((u) => [u.id, u]));
  const visible = db.products.filter((p) => !p.exclusiveSold);

  const nq = norm(q);
  const matchesQ = (p: Product) =>
    !nq ||
    norm(
      [p.title, p.description, PRODUCT_TYPE_LABEL[p.type], p.formats.join(" "), p.sizes ?? "", users.get(p.designerId)?.name ?? ""].join(" "),
    ).includes(nq);

  const searched = visible.filter(matchesQ);
  const results = searched
    .filter((p) => type === "all" || p.type === type)
    .sort((a, b) =>
      sort === "new" ? b.createdAt.localeCompare(a.createdAt) : sort === "cheap" ? minPrice(a) - minPrice(b) : b.sales - a.sales,
    );

  const browsing = !q && type === "all" && sort === "popular";
  const drop = visible
    .filter((p) => p.preorder && daysLeft(p.preorder.endsAt) > 0)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const bySales = [...visible].sort((a, b) => b.sales - a.sales);
  // the big feature is the live drop; without one, the bestseller takes the spot
  const feature = drop ?? bySales[0];
  const bestseller = bySales.find((p) => p.id !== feature?.id);

  const isDesigner = user.role === "designer";
  const mine = db.products.filter((p) => p.designerId === user.id);
  const mySales = mine.reduce((s, p) => s + p.sales, 0);
  const myOrders = db.orders
    .filter((o) => o.buyerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // live price range per license, for the explainer
  const range = (l: License) => {
    const xs = visible.map((p) => p.prices[l]).filter((x): x is number => Boolean(x));
    return xs.length ? `${somShort(Math.min(...xs)).replace(" so‘m", "")} – ${somShort(Math.max(...xs))}` : "—";
  };

  return (
    <div className="rise">
      {/* masthead */}
      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="label text-accent!">Do‘kon · {visible.length} ta mahsulot</p>
          <h1 className="display mt-2 text-[40px] leading-[1.02] sm:text-[56px]">
            Tayyor andoza, <em className="font-normal">litsenziya</em> bilan
          </h1>
          <p className="mt-3 max-w-xl text-[15px] text-muted">
            Andoza, print va tech pack shablonlari to‘g‘ridan-to‘g‘ri dizaynerdan. Har bir fayl muallif nomiga muhrlangan, huquqingiz
            litsenziyada yozilgan.
          </p>
        </div>
        {isDesigner && (
          <ButtonLink href="/shop/new" variant="solid">
            + Mahsulot qo‘shish
          </ButtonLink>
        )}
      </header>

      {/* editorial feature */}
      {browsing && feature && (
        <section className="mb-10 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <Link href={`/shop/${feature.id}`} className="group relative block overflow-hidden rounded-3xl border border-rule">
            <ProductVisual type={feature.type} cover={feature.cover} className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[460px]" />
            <div
              className="absolute inset-x-0 bottom-0 z-10 grid gap-3 p-5 pt-16 sm:p-8 sm:pt-32"
              style={{ ...onPhoto, background: "linear-gradient(transparent, rgba(10,12,20,.72))" }}
            >
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-85">
                {feature.preorder ? "Drop · oldindan buyurtma" : `№ 1 · ${PRODUCT_TYPE_LABEL[feature.type]} · ${feature.sales} sotuv`}
              </p>
              <h2 className="display text-[34px] leading-[1.02] sm:text-[48px]">{feature.title}</h2>
              <p className="max-w-md text-[14.5px] opacity-85">
                {users.get(feature.designerId)?.name}
                <span className="hidden sm:inline"> · {feature.description}</span>
              </p>
              {feature.preorder && (
                <div className="grid max-w-sm gap-1.5">
                  <span className="block h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,.25)" }}>
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${Math.min(100, (feature.preorder.current / feature.preorder.target) * 100)}%`, background: "var(--sw-rose)" }}
                    />
                  </span>
                  <span className="flex justify-between font-mono text-[11.5px] opacity-90">
                    <span>
                      {feature.preorder.current} / {feature.preorder.target} buyurtma
                    </span>
                    <span>{daysLeft(feature.preorder.endsAt)} kun qoldi</span>
                  </span>
                </div>
              )}
              <span className="mt-1 inline-flex h-10 w-fit items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold" style={{ background: "#fff", color: "#171922" }}>
                {fromPrice(feature)} · {feature.preorder ? "Buyurtma berish" : "Ko‘rish"} →
              </span>
            </div>
          </Link>

          <div className="grid content-start gap-4">
            {isDesigner ? (
              <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-sheet sm:p-7">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-70">Dizaynerlar uchun</p>
                <p className="display mt-3 text-[32px] leading-[1.05]">O‘z andozangizni soting</p>
                <p className="mt-2 max-w-sm text-[14px] opacity-80">
                  Bir marta yarating, har sotuvdan daromad oling. Fayl sizning nomingizga muhrlanadi, huquqni litsenziya belgilaydi.
                </p>
                <p className="mt-4 font-mono text-[12px] opacity-75">
                  {mine.length ? `Sizda ${mine.length} ta mahsulot · ${mySales} sotuv` : "Hali mahsulotingiz yo‘q"}
                </p>
                <Link href="/shop/new" className="mt-4 inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
                  Mahsulot qo‘shish →
                </Link>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-sheet sm:p-7">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] opacity-70">Brendlar uchun</p>
                <p className="display mt-3 text-[32px] leading-[1.05]">Huquqingiz qog‘ozda</p>
                <p className="mt-2 max-w-sm text-[14px] opacity-80">
                  Shaxsiy, tijorat yoki eksklyuziv: nimaga ruxsat borligi xarid paytida aniq yoziladi. Eksklyuziv dizayn do‘kondan olinadi.
                </p>
                <a href="#litsenziya" className="mt-4 inline-flex h-10 items-center rounded-full bg-sheet px-4 text-[13.5px] font-semibold text-ink">
                  Farqini ko‘rish ↓
                </a>
              </div>
            )}

            {bestseller && (
              <Link href={`/shop/${bestseller.id}`} className="lift group flex gap-4 rounded-3xl border border-rule bg-sheet p-3">
                <ProductVisual type={bestseller.type} cover={bestseller.cover} className="aspect-square w-28 flex-none rounded-2xl sm:w-32" />
                <div className="grid min-w-0 content-center gap-1 py-1 pr-1">
                  <p className="label text-rose!">{drop ? "№ 1 · eng ko‘p sotilgan" : "№ 2 · ko‘p sotilgan"}</p>
                  <p className="display truncate text-[21px] leading-tight group-hover:text-accent">{bestseller.title}</p>
                  <p className="truncate text-[12.5px] text-muted">{users.get(bestseller.designerId)?.name}</p>
                  <p className="mt-1 text-[13px]">
                    <b className="font-semibold">{fromPrice(bestseller)}</b>
                    <span className="text-muted">
                      {" "}
                      · {ratingText(bestseller)} · {bestseller.sales} sotuv
                    </span>
                  </p>
                </div>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* filter bar */}
      <div className="sticky top-16 z-20 -mx-4 mb-7 border-y border-rule bg-paper/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ShopSearch q={q} type={type} sort={sort} />
          <nav aria-label="Saralash" className="flex w-fit gap-1 rounded-full border border-rule bg-sheet p-1">
            {SORTS.map((s) => (
              <Link
                key={s.key}
                href={shopHref(q, type, s.key)}
                scroll={false}
                aria-current={sort === s.key ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-semibold transition",
                  sort === s.key ? "bg-ink text-sheet" : "text-muted hover:text-ink",
                )}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </div>
        <nav aria-label="Mahsulot turi" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0 [scrollbar-width:none]">
          {TYPES.map((t) => {
            const n = t.key === "all" ? searched.length : searched.filter((p) => p.type === t.key).length;
            const active = type === t.key;
            return (
              <Link
                key={t.key}
                href={shopHref(q, t.key, sort)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex h-9 flex-none items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition",
                  active ? "bg-ink text-sheet" : "border border-rule bg-sheet text-ink hover:border-ink/40",
                )}
              >
                {t.label}
                <span className={cn("font-mono text-[11px]", active ? "opacity-70" : "text-muted")}>{n}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* results */}
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13.5px] text-muted">
          {q ? (
            <>
              «<b className="text-ink">{q}</b>» bo‘yicha {results.length} ta natija
            </>
          ) : (
            <>{results.length} ta mahsulot</>
          )}
        </p>
        {(q || type !== "all" || sort !== "popular") && (
          <Link href="/shop" scroll={false} className="text-[13px] font-semibold text-accent">
            Tozalash
          </Link>
        )}
      </div>

      {results.length ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-11 lg:grid-cols-3">
          {results.map((p) => (
            <ProductCard key={p.id} p={p} designer={users.get(p.designerId)} />
          ))}
        </div>
      ) : (
        <Empty
          title="Hech narsa topilmadi"
          action={
            <ButtonLink href="/shop" variant="ghost" scroll={false}>
              Filtrni tozalash
            </ButtonLink>
          }
        >
          Boshqa so‘z bilan qidiring yoki turini o‘zgartiring.
        </Empty>
      )}

      {/* purchases */}
      {myOrders.length > 0 && (
        <>
          <SectionHead title="Xaridlaringiz" />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {myOrders.slice(0, 6).map((o) => {
              const p = db.products.find((x) => x.id === o.productId);
              if (!p) return null;
              return (
                <Link key={o.id} href={`/shop/${p.id}`} className="lift flex min-w-0 items-center gap-3 rounded-2xl border border-rule bg-sheet p-2.5">
                  <ProductVisual type={p.type} cover={p.cover} className="h-14 w-16 flex-none rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{p.title}</p>
                    <p className="truncate font-mono text-[11px] text-muted">
                      {o.id.toUpperCase()} · {somShort(o.price)}
                    </p>
                  </div>
                  <Chip tone={o.license === "eksklyuziv" ? "ink" : "ok"}>✓ {LICENSE_LABEL[o.license]}</Chip>
                </Link>
              );
            })}
          </div>
        </>
      )}

      {/* license explainer */}
      <section id="litsenziya" className="mt-14 scroll-mt-40 border-t border-ink/80 pt-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="display text-[30px] leading-tight sm:text-[36px]">
            Uch litsenziya, <em className="font-normal">bitta qoida</em>
          </h2>
          <p className="max-w-sm text-[13.5px] text-muted">Xarid paytida tanlaysiz. Qaysi biri taklif qilinishini dizayner belgilaydi.</p>
        </div>
        <div className="grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-3">
          {LICENSE_ORDER.map((l, i) => (
            <div key={l} className="grid content-start gap-2 bg-sheet p-5">
              <p className="flex items-baseline justify-between">
                <span className="display text-[38px] italic leading-none text-muted/60">0{i + 1}</span>
                <span className="font-mono text-[11px] text-muted">{range(l)}</span>
              </p>
              <p className="display mt-1 text-[24px] leading-tight">{LICENSE_LABEL[l]}</p>
              <p className="text-[13.5px] text-muted">{LICENSE_RULE[l]}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
