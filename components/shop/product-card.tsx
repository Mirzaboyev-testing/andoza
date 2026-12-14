import Link from "next/link";
import type { License, Product, User } from "@/lib/types";
import { LICENSE_LABEL, PRODUCT_TYPE_LABEL } from "@/lib/labels";
import { cn, daysLeft, somShort } from "@/lib/format";
import { Bar } from "@/components/ui/primitives";
import { ProductVisual } from "./product-visual";

// Shop helpers + the lookbook-style product tile. Server- and client-safe.

export const LICENSE_ORDER: License[] = ["shaxsiy", "tijorat", "eksklyuziv"];

export function licensesOf(p: Product): License[] {
  return LICENSE_ORDER.filter((l) => (p.prices[l] ?? 0) > 0);
}

export function minPrice(p: Product): number {
  const xs = licensesOf(p).map((l) => p.prices[l] ?? 0);
  return xs.length ? Math.min(...xs) : 0;
}

export function ratingText(p: Product): string {
  return p.rating > 0 ? `★ ${p.rating.toString().replace(".", ",")}` : "Yangi";
}

export function fromPrice(p: Product): string {
  return `${somShort(minPrice(p))}dan`;
}

export function PreorderMeter({ p, className }: { p: Product; className?: string }) {
  if (!p.preorder) return null;
  const { current, target, endsAt } = p.preorder;
  const left = daysLeft(endsAt);
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Bar pct={(current / target) * 100} tone="rose" />
      <div className="flex justify-between gap-2 font-mono text-[11px] text-muted">
        <span>
          <b className="font-semibold text-rose">{current}</b> / {target} buyurtma
        </span>
        <span>{left > 0 ? `${left} kun qoldi` : "Yakunlandi"}</span>
      </div>
    </div>
  );
}

export function ProductCard({ p, designer, className }: { p: Product; designer?: User; className?: string }) {
  const meta = [p.formats.join(" · "), p.sizes, designer?.name.replace(" (demo)", "")].filter(Boolean).join(" · ");
  return (
    <Link href={`/shop/view?id=${p.id}`} className={cn("group block min-w-0 rounded-2xl", className)}>
      <div className="relative overflow-hidden rounded-2xl border border-rule">
        <ProductVisual type={p.type} cover={p.cover} seed={p.id} src={p.photo} className="aspect-[5/4]" />
        <span className="absolute left-2 top-2 z-10 max-w-[calc(100%-16px)] truncate rounded-full bg-sheet/90 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-ink backdrop-blur sm:left-3 sm:top-3">
          {PRODUCT_TYPE_LABEL[p.type]}
        </span>
        {p.preorder && (
          <span className="absolute bottom-2 left-2 z-10 rounded-full bg-rose px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-sheet sm:bottom-3 sm:left-3">
            ● Oldindan
          </span>
        )}
      </div>
      <div className="grid gap-1 px-0.5 pt-3">
        <p className="label truncate">{licensesOf(p).map((l) => LICENSE_LABEL[l]).join(" · ")}</p>
        <h3 className="display line-clamp-2 text-[17px] leading-[1.15] transition-colors group-hover:text-accent sm:text-[21px]">{p.title}</h3>
        <p className="truncate font-mono text-[11px] text-muted">{meta}</p>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <span className="text-[14px] font-semibold [font-variant-numeric:tabular-nums] sm:text-[15px]">{fromPrice(p)}</span>
          <span className="text-[12px] text-muted">
            <span className="text-ink">{ratingText(p)}</span> · {p.sales} sotuv
          </span>
        </div>
        {p.preorder && <PreorderMeter p={p} className="mt-2" />}
      </div>
    </Link>
  );
}
