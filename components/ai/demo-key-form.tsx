"use client";

import { useId, useState } from "react";
import { setBrowserKey } from "@/lib/ai/client";
import { Button, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/format";

// "Demo kalit": a Gemini API key kept only in this browser (localStorage), used
// when the site has no AI proxy. The key is never prefilled, shown or logged.

export function DemoKeyForm({ active, className }: { active: boolean; className?: string }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function save(e: React.FormEvent) {
    e.preventDefault();
    const key = value.trim();
    if (key.length < 20 || /\s/.test(key)) {
      setError("Kalit to‘liq emas. Google AI Studio’dan nusxa olib, qayta qo‘ying.");
      return;
    }
    setBrowserKey(key);
    setValue("");
    setError("");
  }

  if (active) {
    return (
      <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
        <p className="text-[13.5px] text-muted">
          <span className="font-semibold text-ink">Demo kalit faol.</span> U faqat shu brauzerda saqlangan.
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={() => setBrowserKey(null)}>
          O‘chirish
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className={cn("grid content-start gap-2", className)} autoComplete="off">
      <label htmlFor={`${id}-key`} className="label">
        Gemini API kaliti (demo)
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={`${id}-key`}
          name="andoza-ai-demo-key"
          type="password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
          }}
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="off"
          placeholder="AIza…"
          aria-describedby={`${id}-warn`}
          aria-invalid={error ? true : undefined}
          className={cn(inputClass, "min-w-0 flex-1 basis-56 font-mono text-[13.5px]")}
        />
        <Button type="submit" variant="solid" disabled={!value.trim()}>
          Saqlash
        </Button>
      </div>
      {error && (
        <p className="text-[12.5px] font-semibold text-rose" role="alert">
          {error}
        </p>
      )}
      <p id={`${id}-warn`} className="rounded-xl bg-warn-soft px-3 py-2 text-[12.5px] leading-snug text-warn">
        Kalit faqat shu qurilmada (brauzer xotirasida) qoladi va so‘rov to‘g‘ridan-to‘g‘ri Google’ga ketadi. Begona kompyuterda kalit
        kiritmang. Haqiqiy o‘rnatishda kalit serverdagi proksida saqlanadi, brauzerga tushmaydi.
      </p>
      <p className="text-[12px] text-muted">
        Kalitni{" "}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="font-semibold text-accent underline-offset-4 hover:underline">
          Google AI Studio
        </a>
        ’da bepul olish mumkin.
      </p>
    </form>
  );
}
