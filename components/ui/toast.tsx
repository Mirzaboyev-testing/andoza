"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type Tone = "default" | "ok" | "error";
type Toast = { id: number; text: string; tone: Tone };

const Ctx = createContext<(text: string, tone?: Tone) => void>(() => {});

/**
 * Non-React code (e.g. lib/db.ts) can show a toast too:
 * window.dispatchEvent(new CustomEvent("andoza-toast", { detail: { text, tone: "error", ms: 9000 } }))
 */
const TOAST_EVENT = "andoza-toast";

/** Show a toast from any client component: const toast = useToast(); toast("Saqlandi", "ok") */
export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const next = useRef(1);

  const push = useCallback((text: string, tone: Tone = "default", ms = 3200) => {
    const id = next.current++;
    setItems((xs) => [...xs, { id, text, tone }]);
    setTimeout(() => setItems((xs) => xs.filter((t) => t.id !== id)), ms);
  }, []);

  useEffect(() => {
    const onEvent = (e: Event) => {
      const d = (e as CustomEvent<{ text?: string; tone?: Tone; ms?: number } | null>).detail;
      if (d?.text) push(d.text, d.tone, d.ms);
    };
    window.addEventListener(TOAST_EVENT, onEvent);
    return () => window.removeEventListener(TOAST_EVENT, onEvent);
  }, [push]);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-[100] flex flex-col items-center gap-2 px-4"
        style={{ bottom: "calc(88px + env(safe-area-inset-bottom, 0px))" }}
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`rise pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium shadow-card ${
              t.tone === "error" ? "bg-rose text-sheet" : "bg-ink text-sheet"
            }`}
          >
            {t.tone === "ok" && <span aria-hidden>✓</span>}
            {t.tone === "error" && <span aria-hidden>!</span>}
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
