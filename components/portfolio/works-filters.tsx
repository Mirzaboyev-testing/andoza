"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/format";
import { Icon } from "@/components/shell/icons";
import { Select, type Option } from "./designer-filters";

// Filter bar for /works (same look as the /designers bar). The view reads the URL; this only edits it.

export type WorksSort = "" | "toliq" | "reyting";

export type WorksFilterState = {
  q: string;
  category: string;
  style: string;
  skill: string;
  available: boolean;
  /** "" = newest first */
  sort: WorksSort;
};

export const EMPTY_WORKS_FILTERS: WorksFilterState = { q: "", category: "", style: "", skill: "", available: false, sort: "" };

const same = (a: WorksFilterState, b: WorksFilterState) =>
  a.q.trim() === b.q.trim() &&
  a.category === b.category &&
  a.style === b.style &&
  a.skill === b.skill &&
  a.available === b.available &&
  a.sort === b.sort;

const SORTS: Option[] = [
  { value: "toliq", label: "To‘liq jarayon" },
  { value: "reyting", label: "Reyting" },
];

export function WorksFilters({
  initial,
  categories,
  styles,
  skills,
  children,
}: {
  initial: WorksFilterState;
  categories: Option[];
  styles: Option[];
  skills: Option[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<WorksFilterState>(initial);
  const [q, setQ] = useState(initial.q);

  // The URL can also change from outside (empty-state link, back button): follow it.
  const [seen, setSeen] = useState<WorksFilterState>(initial);
  if (!same(seen, initial)) {
    setSeen(initial);
    if (!same(initial, state)) {
      setState(initial);
      setQ(initial.q);
    }
  }

  const push = useCallback(
    (next: WorksFilterState) => {
      setState(next);
      const sp = new URLSearchParams();
      if (next.q.trim()) sp.set("q", next.q.trim());
      if (next.category) sp.set("category", next.category);
      if (next.style) sp.set("style", next.style);
      if (next.skill) sp.set("skill", next.skill);
      if (next.available) sp.set("available", "1");
      if (next.sort) sp.set("sort", next.sort);
      const qs = sp.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [pathname, router],
  );

  // debounced search
  useEffect(() => {
    if (q.trim() === state.q.trim()) return;
    const t = setTimeout(() => push({ ...state, q }), 320);
    return () => clearTimeout(t);
  }, [q, state, push]);

  const set = <K extends keyof WorksFilterState>(key: K, value: WorksFilterState[K]) => {
    const next: WorksFilterState = { ...state, q };
    next[key] = value;
    push(next);
  };
  const active = Boolean(q.trim() || state.category || state.style || state.skill || state.available);

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-2xl border border-rule bg-sheet p-3 sm:p-4">
        <div className="relative min-w-0">
          <label htmlFor="works-q" className="sr-only">
            Ishlarni qidirish
          </label>
          <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon name="search" size={17} />
          </span>
          <input
            id="works-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ish, mato yoki dizayner: «trench», «atlas», «Madina»…"
            className="h-11 w-full rounded-full border border-rule bg-paper pl-10 pr-4 text-[14.5px] text-ink outline-none transition placeholder:text-muted/80 focus:border-accent focus:bg-sheet focus:ring-2 focus:ring-accent/15"
            autoComplete="off"
          />
        </div>

        <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none]" role="group" aria-label="Toifa">
          <div className="flex w-max gap-1.5">
            {[{ value: "", label: "Hammasi" }, ...categories].map((c) => {
              const on = state.category === c.value;
              return (
                <button
                  key={c.value || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("category", c.value)}
                  className={cn(
                    "h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition",
                    on ? "bg-ink text-sheet" : "border border-rule text-muted hover:border-ink/30 hover:text-ink",
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="sm:w-[170px]">
            <Select id="works-style" label="Uslub" value={state.style} options={styles} onChange={(v) => set("style", v)} all="Uslub" />
          </div>
          <div className="sm:w-[200px]">
            <Select id="works-skill" label="Ko‘nikma" value={state.skill} options={skills} onChange={(v) => set("skill", v)} all="Ko‘nikma" />
          </div>
          <div className="sm:w-[190px]">
            <Select id="works-sort" label="Saralash" value={state.sort} options={SORTS} onChange={(v) => set("sort", v as WorksSort)} all="Eng yangi" />
          </div>
          <label
            htmlFor="works-available"
            className={cn(
              "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-[13.5px] font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
              state.available ? "border-ok/40 bg-ok-soft text-ok" : "border-rule text-muted hover:border-ink/30 hover:text-ink",
            )}
          >
            <input id="works-available" type="checkbox" className="sr-only" checked={state.available} onChange={(e) => set("available", e.target.checked)} />
            <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full", state.available ? "bg-ok" : "bg-rule")} />
            <span className="sm:hidden">Buyurtma oladi</span>
            <span className="hidden sm:inline">Faqat buyurtma oladiganlar</span>
          </label>
          {active && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                push({ ...EMPTY_WORKS_FILTERS, sort: state.sort });
              }}
              className="col-span-2 h-10 rounded-full px-3 text-[13px] font-semibold text-accent hover:underline sm:col-span-1 sm:ml-auto"
            >
              Filtrlarni tozalash
            </button>
          )}
        </div>
      </div>

      <div className={cn("transition-opacity duration-200", pending && "opacity-55")} aria-busy={pending}>
        {children}
      </div>
    </div>
  );
}
