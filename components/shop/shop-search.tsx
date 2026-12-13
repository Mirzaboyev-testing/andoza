"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/shell/icons";
import { cn } from "@/lib/format";

/** Debounced search box that keeps ?q= in the URL (type/sort are preserved). */
export function ShopSearch({ q, type, sort }: { q: string; type: string; sort: string }) {
  const router = useRouter();
  const [value, setValue] = useState(q);
  const [pushed, setPushed] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const [pending, startTransition] = useTransition();

  // ?q= changed from outside (e.g. "Tozalash" link) → reflect it in the box.
  if (q !== prevQ) {
    setPrevQ(q);
    if (q !== pushed) {
      setValue(q);
      setPushed(q);
    }
  }

  useEffect(() => {
    const next = value.trim();
    if (next === q || next === pushed) return;
    const t = setTimeout(() => {
      setPushed(next);
      const sp = new URLSearchParams();
      if (next) sp.set("q", next);
      if (type && type !== "all") sp.set("type", type);
      if (sort && sort !== "popular") sp.set("sort", sort);
      const qs = sp.toString();
      startTransition(() => router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false }));
    }, 320);
    return () => clearTimeout(t);
  }, [value, q, pushed, type, sort, router]);

  return (
    <div className="relative w-full sm:max-w-sm">
      <label htmlFor="shop-q" className="sr-only">
        Do‘kondan qidirish
      </label>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="search" size={17} />
      </span>
      <input
        id="shop-q"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Andoza, print, dizayner…"
        autoComplete="off"
        className="h-11 w-full rounded-full border border-rule bg-sheet pl-10 pr-10 text-[14.5px] text-ink outline-none transition placeholder:text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/15"
      />
      <span
        aria-hidden
        className={cn(
          "absolute right-4 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-accent transition-opacity",
          pending ? "animate-pulse opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
