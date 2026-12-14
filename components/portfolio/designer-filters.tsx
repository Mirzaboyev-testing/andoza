"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/format";
import { Icon } from "@/components/shell/icons";

// Filter bar for /designers. The view reads the URL (useSearchParams); this only edits it.

export type FilterState = {
  q: string;
  specialty: string;
  skill: string;
  level: string;
  city: string;
  available: boolean;
  brief: string;
};

export type Option = { value: string; label: string };

const same = (a: FilterState, b: FilterState) =>
  a.q.trim() === b.q.trim() &&
  a.specialty === b.specialty &&
  a.skill === b.skill &&
  a.level === b.level &&
  a.city === b.city &&
  a.available === b.available &&
  a.brief === b.brief;

export const selectClass =
  "h-10 w-full appearance-none rounded-full border border-rule bg-sheet pl-4 pr-9 text-[13.5px] text-ink outline-none transition hover:border-ink/30 focus:border-accent focus:ring-2 focus:ring-accent/15";

export function Select({ id, label, value, options, onChange, all }: { id: string; label: string; value: string; options: Option[]; onChange: (v: string) => void; all: string }) {
  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(selectClass, value && "border-ink/40 font-semibold")}>
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-muted">
        ▼
      </span>
    </div>
  );
}

export function DesignerFilters({
  initial,
  specialties,
  skills,
  levels,
  cities,
  briefs,
  children,
}: {
  initial: FilterState;
  specialties: Option[];
  skills: Option[];
  levels: Option[];
  cities: Option[];
  /** company viewer only: its open briefs */
  briefs?: Option[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<FilterState>(initial);
  const [q, setQ] = useState(initial.q);

  // The URL can also change from outside (empty-state link, back button): follow it.
  const [seen, setSeen] = useState<FilterState>(initial);
  if (!same(seen, initial)) {
    setSeen(initial);
    if (!same(initial, state)) {
      setState(initial);
      setQ(initial.q);
    }
  }

  const push = useCallback(
    (next: FilterState) => {
      setState(next);
      const sp = new URLSearchParams();
      if (next.q.trim()) sp.set("q", next.q.trim());
      if (next.specialty) sp.set("specialty", next.specialty);
      if (next.skill) sp.set("skill", next.skill);
      if (next.level) sp.set("level", next.level);
      if (next.city) sp.set("city", next.city);
      if (next.available) sp.set("available", "1");
      if (next.brief) sp.set("brief", next.brief);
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

  const set = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    const next: FilterState = { ...state, q };
    next[key] = value;
    push(next);
  };
  const active = Boolean(q.trim() || state.specialty || state.skill || state.level || state.city || state.available || state.brief);

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 rounded-2xl border border-rule bg-sheet p-3 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="designer-q" className="sr-only">
              Qidirish
            </label>
            <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" size={17} />
            </span>
            <input
              id="designer-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ism, mutaxassislik yoki ko‘nikma: «tech pack», «Buxoro»…"
              className="h-11 w-full rounded-full border border-rule bg-paper pl-10 pr-4 text-[14.5px] text-ink outline-none transition placeholder:text-muted/80 focus:border-accent focus:bg-sheet focus:ring-2 focus:ring-accent/15"
              autoComplete="off"
            />
          </div>
          {briefs && briefs.length > 0 && (
            <div className="relative md:w-[300px]">
              <label htmlFor="designer-brief" className="sr-only">
                Buyurtma bo‘yicha saralash
              </label>
              <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-accent">
                <Icon name="spark" size={16} />
              </span>
              <select
                id="designer-brief"
                value={state.brief}
                onChange={(e) => set("brief", e.target.value)}
                className={cn(
                  "h-11 w-full appearance-none rounded-full border pl-10 pr-9 text-[13.5px] font-semibold outline-none transition focus:ring-2 focus:ring-accent/20",
                  state.brief ? "border-accent bg-accent-soft text-accent" : "border-rule bg-paper text-ink hover:border-ink/30",
                )}
              >
                <option value="">Buyurtma bo‘yicha saralash</option>
                {briefs.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
              <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-muted">
                ▼
              </span>
            </div>
          )}
        </div>

        <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none]" role="group" aria-label="Mutaxassislik">
          <div className="flex w-max gap-1.5">
            {[{ value: "", label: "Hammasi" }, ...specialties].map((s) => {
              const on = state.specialty === s.value;
              return (
                <button
                  key={s.value || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("specialty", s.value)}
                  className={cn(
                    "h-9 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition",
                    on ? "bg-ink text-sheet" : "border border-rule text-muted hover:border-ink/30 hover:text-ink",
                  )}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <div className="sm:w-[210px]">
            <Select id="designer-skill" label="Tasdiqlangan ko‘nikma" value={state.skill} options={skills} onChange={(v) => set("skill", v)} all="✓ Ko‘nikma" />
          </div>
          <div className="sm:w-[160px]">
            <Select id="designer-level" label="Daraja" value={state.level} options={levels} onChange={(v) => set("level", v)} all="Daraja" />
          </div>
          <div className="sm:w-[170px]">
            <Select id="designer-city" label="Shahar" value={state.city} options={cities} onChange={(v) => set("city", v)} all="Shahar" />
          </div>
          <label
            htmlFor="designer-available"
            className={cn(
              "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-[13.5px] font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
              state.available ? "border-ok/40 bg-ok-soft text-ok" : "border-rule text-muted hover:border-ink/30 hover:text-ink",
            )}
          >
            <input
              id="designer-available"
              type="checkbox"
              className="sr-only"
              checked={state.available}
              onChange={(e) => set("available", e.target.checked)}
            />
            <span aria-hidden className={cn("h-2 w-2 rounded-full", state.available ? "bg-ok" : "bg-rule")} />
            Buyurtma oladi
          </label>
          {active && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                push({ q: "", specialty: "", skill: "", level: "", city: "", available: false, brief: "" });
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
