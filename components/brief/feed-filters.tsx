"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, SKILL_LABEL } from "@/lib/labels";
import type { Skill } from "@/lib/types";
import { cn } from "@/lib/format";
import { inputClass } from "@/components/ui/primitives";
import { Icon } from "@/components/shell/icons";

// Designer feed filters. State lives in the URL (?q=&category=&skill=&top=1).

type Filters = { q: string; category: string; skill: string; top: boolean };

export function FeedFilters({ initial }: { initial: Filters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(initial.q);
  const [pushed, setPushed] = useState(initial.q);
  const [prevQ, setPrevQ] = useState(initial.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ?q= changed from outside (e.g. the "Filtrlarni tozalash" link) → reflect it in the box,
  // so the next filter change doesn't bring the old search back.
  if (initial.q !== prevQ) {
    setPrevQ(initial.q);
    if (initial.q !== pushed) {
      setText(initial.q);
      setPushed(initial.q);
    }
  }

  function go(next: Partial<Filters>) {
    const f = { ...initial, q: text, ...next };
    setPushed(f.q.trim());
    const p = new URLSearchParams();
    if (f.q.trim()) p.set("q", f.q.trim());
    if (f.category) p.set("category", f.category);
    if (f.skill) p.set("skill", f.skill);
    if (f.top) p.set("top", "1");
    const qs = p.toString();
    startTransition(() => router.replace(qs ? `/briefs?${qs}` : "/briefs", { scroll: false }));
  }

  const active = Boolean(initial.q || initial.category || initial.skill || initial.top);
  const select = cn(inputClass, "h-11 appearance-none bg-sheet py-0 pr-9");

  return (
    <div className={cn("grid gap-2.5 rounded-2xl border border-rule bg-sheet p-3 transition-opacity sm:p-3.5", pending && "opacity-70")}>
      <div className="grid gap-2.5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="relative">
          <label htmlFor="feed-q" className="sr-only">
            Qidirish
          </label>
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            <Icon name="search" size={17} />
          </span>
          <input
            id="feed-q"
            type="search"
            value={text}
            onChange={(e) => {
              const v = e.target.value;
              setText(v);
              if (timer.current) clearTimeout(timer.current);
              timer.current = setTimeout(() => go({ q: v }), 320);
            }}
            placeholder="Buyurtma, kategoriya yoki kompaniya"
            className={cn(inputClass, "h-11 bg-sheet py-0 pl-10")}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:contents">
          <div className="relative">
            <label htmlFor="feed-category" className="sr-only">
              Kategoriya
            </label>
            <select id="feed-category" value={initial.category} onChange={(e) => go({ category: e.target.value })} className={select}>
              <option value="">Barcha kategoriyalar</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
          <div className="relative">
            <label htmlFor="feed-skill" className="sr-only">
              Ko‘nikma
            </label>
            <select id="feed-skill" value={initial.skill} onChange={(e) => go({ skill: e.target.value })} className={select}>
              <option value="">Barcha ko‘nikmalar</option>
              {(Object.keys(SKILL_LABEL) as Skill[]).map((s) => (
                <option key={s} value={s}>
                  {SKILL_LABEL[s]}
                </option>
              ))}
            </select>
            <Chevron />
          </div>
        </div>
        <button
          type="button"
          aria-pressed={initial.top}
          onClick={() => go({ top: !initial.top })}
          className={cn(
            "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 text-[13.5px] font-semibold transition",
            initial.top ? "border-accent bg-accent-soft text-accent" : "border-rule bg-sheet text-ink hover:border-ink/40",
          )}
        >
          <span
            aria-hidden
            className={cn("grid h-4 w-4 place-items-center rounded-[5px] border text-[10px]", initial.top ? "border-accent bg-accent text-on-accent" : "border-rule")}
          >
            {initial.top ? "✓" : ""}
          </span>
          Faqat 70%+
        </button>
      </div>
      {active && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (timer.current) clearTimeout(timer.current);
              setText("");
              go({ q: "", category: "", skill: "", top: false });
            }}
            className="text-[12.5px] font-semibold text-accent hover:underline"
          >
            Filtrlarni tozalash
          </button>
        </div>
      )}
    </div>
  );
}

function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted">
      <path d="M6 8l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
