import type { ReactNode } from "react";
import type { DraftField, ParsedBrief } from "@/lib/ai/types";
import { cn } from "@/lib/format";
import { FIELD_LABEL } from "./bits";

// "Siz yozdingiz" — the company's sentence with the fragments the AI understood
// highlighted and numbered, next to what each fragment became.

function duration(ms: number): string {
  return ms < 1000 ? `${Math.max(1, ms)} ms` : `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

const logical = (f: DraftField) => (f === "budgetFrom" ? "budgetTo" : f);

export function ParsedQuote({ text, parsed, onEdit }: { text: string; parsed: ParsedBrief; onEdit: () => void }) {
  const spans = parsed.evidence.filter((e) => e.start >= 0).sort((a, b) => a.start - b.start);
  const parts: ReactNode[] = [];
  const shown: typeof spans = [];
  let pos = 0;
  for (const s of spans) {
    if (s.start < pos) continue;
    if (s.start > pos) parts.push(text.slice(pos, s.start));
    shown.push(s);
    parts.push(
      <mark key={`${s.start}-${s.field}`} className="rounded-md bg-accent-soft px-1 text-accent [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
        {text.slice(s.start, s.start + s.quote.length)}
        <sup className="ml-0.5 font-mono text-[10px] font-semibold not-italic">{shown.length}</sup>
      </mark>,
    );
    pos = s.start + s.quote.length;
  }
  parts.push(text.slice(pos));

  const fromText = new Set(shown.map((s) => logical(s.field)));
  const decided = new Set(parsed.filled.map(logical).filter((f) => f !== "cover" && f !== "title"));
  const inferred = [...decided].filter((f) => !fromText.has(f));
  const total = decided.size + (parsed.estimated.length ? 1 : 0);

  return (
    <section className="overflow-hidden rounded-3xl border border-rule bg-sheet">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label">Siz yozdingiz</span>
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-ink px-2.5 font-mono text-[10.5px] font-medium text-sheet">
            ✦ AI tahlil · {parsed.source === "gemini" ? "Gemini" : "offline"} · {duration(parsed.ms)}
          </span>
        </div>
        <button type="button" onClick={onEdit} className="text-[13px] font-semibold text-accent underline-offset-4 hover:underline">
          Matnni tahrirlash
        </button>
      </div>

      <div className="grid gap-6 px-5 py-6 sm:px-7 lg:grid-cols-[minmax(0,1fr)_200px] lg:items-end">
        <blockquote className="display text-[22px] italic leading-[1.4] text-ink sm:text-[27px]">
          <span aria-hidden className="mr-1 text-muted">«</span>
          {parts}
          <span aria-hidden className="ml-1 text-muted">»</span>
        </blockquote>
        <div className="flex items-end gap-3 lg:flex-col lg:items-end lg:gap-1 lg:text-right">
          <p className="display text-[44px] leading-none [font-variant-numeric:lining-nums]">
            1<span className="mx-1.5 text-muted">→</span>
            {total}
          </p>
          <p className="pb-1 text-[12.5px] leading-snug text-muted lg:pb-0">
            jumladan
            <br className="hidden lg:block" /> {total} ta maydon
          </p>
        </div>
      </div>

      {shown.length > 0 && (
        <ol className="grid gap-2 px-5 pb-5 sm:grid-cols-2 sm:px-7 xl:grid-cols-3">
          {shown.map((s, i) => (
            <li
              key={`${s.start}-${s.field}`}
              className="rise flex items-start gap-3 rounded-2xl border border-rule bg-paper px-3.5 py-3"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full bg-accent font-mono text-[10px] font-semibold text-on-accent">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="label">{FIELD_LABEL[s.field]}</p>
                <p className="mt-0.5 text-[14.5px] font-semibold leading-snug text-ink">{s.result}</p>
                <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted">«{s.quote}»</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {(inferred.length > 0 || parsed.estimated.length > 0) && (
        <p className={cn("border-t border-rule px-5 py-3.5 text-[13.5px] text-muted sm:px-7", "pattern-paper")}>
          <span className="font-semibold text-accent">✦ AI xulosasi:</span>{" "}
          {inferred.length > 0 && (
            <>
              matnda aytilmagan {inferred.map((f) => FIELD_LABEL[f].toLowerCase()).join(", ")} ham to‘ldirildi
              {parsed.estimated.length ? "; " : "."}
            </>
          )}
          {parsed.estimated.length > 0 && <>byudjet bozor bahosi bo‘yicha taxmin qilindi.</>} Pastda istalgan maydonni o‘zgartiring.
        </p>
      )}
    </section>
  );
}
