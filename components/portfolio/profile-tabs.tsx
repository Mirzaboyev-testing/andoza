"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { cn } from "@/lib/format";

// Keyboard-accessible tabs whose state lives in the URL (?tab=…), so every tab
// can be linked to. Other query params (slug, …) are kept.

export type TabDef<K extends string> = { key: K; label: string; count?: number };

/**
 * Active tab from ?tab=, plus a setter that updates the URL (replace, no scroll).
 * The new tab shows at once; the URL catches up in the background.
 * `aliases` maps old tab names to new ones (e.g. loyihalar → ishlar).
 */
export function useTabParam<K extends string>(keys: readonly K[], fallback: K, aliases: Partial<Record<string, K>> = {}): [K, (k: K) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get("tab") ?? "";
  const fromUrl: K = (keys as readonly string[]).includes(raw) ? (raw as K) : (aliases[raw] ?? fallback);
  // Optimistic pick, valid only while the URL still shows the tab it was made on.
  const [picked, setPicked] = useState<{ tab: K; on: K } | null>(null);
  const tab = picked && picked.on === fromUrl ? picked.tab : fromUrl;

  const select = (k: K) => {
    if (k === tab) return;
    setPicked({ tab: k, on: fromUrl });
    const next = new URLSearchParams(sp.toString());
    if (k === fallback) next.delete("tab");
    else next.set("tab", k);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return [tab, select];
}

export const tabId = (base: string, key: string) => `${base}-tab-${key}`;
export const panelId = (base: string, key: string) => `${base}-panel-${key}`;

/** role="tablist" with roving focus: ←/→ move, Home/End jump. Scrolls sideways on narrow screens. */
export function TabList<K extends string>({
  tabs,
  active,
  onSelect,
  label,
  idBase,
  className,
}: {
  tabs: TabDef<K>[];
  active: K;
  onSelect: (k: K) => void;
  label: string;
  idBase: string;
  className?: string;
}) {
  const refs = useRef(new Map<K, HTMLButtonElement>());

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    const j =
      e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    const k = tabs[j]!.key;
    onSelect(k);
    refs.current.get(k)?.focus();
  };

  return (
    <div className={cn("-mx-1 overflow-x-auto px-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      <div role="tablist" aria-label={label} className="flex w-max min-w-full gap-1 border-b border-rule">
        {tabs.map((t, i) => {
          const on = t.key === active;
          return (
            <button
              key={t.key}
              ref={(el) => {
                if (el) refs.current.set(t.key, el);
                else refs.current.delete(t.key);
              }}
              type="button"
              role="tab"
              id={tabId(idBase, t.key)}
              aria-controls={on ? panelId(idBase, t.key) : undefined}
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onSelect(t.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "-mb-px flex items-center gap-1.5 whitespace-nowrap rounded-t-lg border-b-2 px-2.5 pb-3 pt-1 text-[14px] font-semibold transition sm:gap-2 sm:px-4 sm:text-[14.5px]",
                on ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={cn("rounded-full px-1.5 py-0.5 font-mono text-[10.5px]", on ? "bg-ink text-sheet" : "bg-rule/70 text-muted")}>{t.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The panel that belongs to the active tab. */
export function TabPanel({ idBase, tab, children, className }: { idBase: string; tab: string; children: React.ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={panelId(idBase, tab)} aria-labelledby={tabId(idBase, tab)} tabIndex={0} className={cn("rounded-2xl", className)}>
      {children}
    </div>
  );
}
