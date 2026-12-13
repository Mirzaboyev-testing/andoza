import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/session";
import { NewProductForm } from "@/components/shop/new-product-form";

export const metadata: Metadata = { title: "Mahsulot qo‘shish" };

/** Earliest pre-order end date (YYYY-MM-DD). */
function tomorrowIso() {
  return new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
}

export default async function NewProductPage() {
  const user = await requireRole("designer");
  return (
    <div className="rise">
      <nav aria-label="Yo‘l" className="mb-5 flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted">
        <Link href="/shop" className="hover:text-ink">
          Do‘kon
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">Yangi mahsulot</span>
      </nav>
      <header className="mb-8 max-w-2xl">
        <p className="label text-accent!">Do‘konga qo‘shish</p>
        <h1 className="display mt-2 text-[38px] leading-[1.04] sm:text-[48px]">
          Bir marta yarating, <em className="font-normal">ko‘p marta soting</em>
        </h1>
        <p className="mt-3 text-[15px] text-muted">
          Andoza, print yoki shablonni yuklang va har bir litsenziyaga narx qo‘ying. Fayl sizning nomingizga muhrlanadi.
        </p>
      </header>
      <NewProductForm designerName={user.name} tomorrow={tomorrowIso()} />
    </div>
  );
}
