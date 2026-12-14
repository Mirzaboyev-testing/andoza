"use client";

import { useState } from "react";
import { cn } from "@/lib/format";
import { factor, fmtCm, parseCm, round2, type GradeGrid, type PomRow } from "@/lib/grading";

// The size chart of /grading: rows = POM, columns = sizes. The base column, the step and
// the tolerance are inputs; every other cell is computed live from them.

type Patch = Partial<Pick<PomRow, "code" | "name" | "base" | "step" | "tol">>;

const numInput =
  "h-8 w-full min-w-0 rounded-lg border border-rule bg-paper px-1 text-center font-mono text-[13px] tabular-nums text-ink outline-none transition hover:border-ink/30 focus:border-accent focus:bg-sheet focus:ring-2 focus:ring-accent/15 aria-[invalid=true]:border-rose aria-[invalid=true]:text-rose";
const textInput =
  "h-8 min-w-0 rounded-lg border border-transparent bg-transparent px-1.5 text-[13.5px] text-ink outline-none transition placeholder:text-muted/70 hover:border-rule focus:border-accent focus:bg-sheet focus:ring-2 focus:ring-accent/15";

/** Decimal input that accepts "46,5" or "46.5": keeps what is typed, reports only valid numbers. */
function NumInput({ value, onValue, label, className }: { value: number; onValue: (n: number) => void; label: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && parseCm(draft) === null;
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={draft ?? fmtCm(value)}
      onFocus={(e) => {
        setDraft(fmtCm(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        const n = parseCm(e.target.value);
        if (n !== null) onValue(n);
      }}
      onBlur={() => setDraft(null)}
      className={cn(numInput, className)}
    />
  );
}

export function GradingTable({
  grid,
  half,
  focusId,
  onPatch,
  onRemove,
}: {
  grid: GradeGrid;
  half: boolean;
  /** row whose name input takes focus (a row just added) */
  focusId?: string;
  onPatch: (id: string, patch: Patch) => void;
  onRemove: (id: string) => void;
}) {
  const { sizes, baseIndex, rows } = grid;
  const baseSize = sizes[baseIndex] ?? "";

  return (
    // relative: the sr-only caption/header spans must not escape the scroller and widen the page
    <div className="relative overflow-x-auto overscroll-x-contain print:overflow-visible" role="region" aria-label="O‘lcham jadvali" tabIndex={0}>
      <table className="w-full min-w-max border-collapse text-[13px]">
        <caption className="sr-only">
          O‘lchov nuqtalari (POM) bo‘yicha o‘lchamlar, santimetrda. Asosiy o‘lcham: {baseSize}. Asosiy ustun, qadam va dopusk tahrirlanadi, qolgan
          kataklar hisoblanadi.
        </caption>
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className="sticky left-0 z-10 bg-sheet py-2.5 pl-4 pr-2 text-left align-bottom shadow-[1px_0_0_var(--rule)] sm:pl-5 print:static print:shadow-none">
              <span className="label">
                <span className="sm:hidden">POM</span>
                <span className="hidden sm:inline">Kod · o‘lchov nuqtasi (POM)</span>
              </span>
            </th>
            {sizes.map((s, i) => (
              <th
                key={s}
                scope="col"
                className={cn("w-[4.25rem] px-1 py-2.5 text-center align-bottom", i === baseIndex && "bg-accent-soft")}
                aria-label={i === baseIndex ? `${s}, asosiy o‘lcham` : undefined}
              >
                {i === baseIndex && <span className="label block text-accent!">asos</span>}
                <span className={cn("font-mono text-[13px] font-semibold", i === baseIndex ? "text-accent" : "text-ink")}>{s}</span>
              </th>
            ))}
            <th scope="col" className="w-[4.75rem] border-l border-rule px-1 py-2.5 text-center align-bottom">
              <span className="label" title="Qo‘shni ikki o‘lcham orasidagi farq">Qadam</span>
            </th>
            <th scope="col" className="w-[4.25rem] px-1 py-2.5 text-center align-bottom">
              <span className="label" title="Dopusk: ruxsat etilgan farq">± sm</span>
            </th>
            <th scope="col" className="w-10 pr-3 print:hidden">
              <span className="sr-only">Amal</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={sizes.length + 4} className="px-5 py-8 text-center text-[13.5px] text-muted">
                Jadval bo‘sh. Pastdagi tugma bilan o‘lchov nuqtasi qo‘shing.
              </td>
            </tr>
          )}
          {rows.map(({ row, values, step, tol }) => {
            const k = factor(row, half);
            const who = row.name.trim() || row.code || "Yangi nuqta";
            return (
              <tr key={row.id} className="group border-b border-rule last:border-b-0">
                <th scope="row" className="sticky left-0 z-10 bg-sheet py-1.5 pl-4 pr-2 text-left font-normal shadow-[1px_0_0_var(--rule)] sm:pl-5 print:static print:shadow-none">
                  <div className="flex items-center gap-1">
                    <input
                      aria-label={`${who}: kod`}
                      value={row.code}
                      maxLength={6}
                      onChange={(e) => onPatch(row.id, { code: e.target.value.toUpperCase() })}
                      className={cn(textInput, "w-9 flex-none px-1 text-center font-mono text-[12.5px] font-semibold text-accent sm:w-11")}
                    />
                    <input
                      aria-label={`${row.code || "Yangi"} qator: o‘lchov nuqtasi nomi`}
                      value={row.name}
                      maxLength={80}
                      placeholder="Masalan: Yoqa kengligi"
                      autoFocus={row.id === focusId}
                      onChange={(e) => onPatch(row.id, { name: e.target.value })}
                      className={cn(textInput, "w-[7.5rem] sm:w-[14rem]")}
                    />
                    {half && row.girth && (
                      <span className="label flex-none text-accent!" title="Yarim o‘lcham: aylananing yarmi">
                        ½
                      </span>
                    )}
                  </div>
                </th>
                {values.map((v, i) =>
                  i === baseIndex ? (
                    <td key={sizes[i]} className="bg-accent-soft px-1 py-1.5">
                      <NumInput
                        value={v}
                        onValue={(n) => onPatch(row.id, { base: round2(n / k) })}
                        label={`${who}: ${sizes[i]} o‘lchamdagi qiymat, sm`}
                        className="border-accent/35 bg-sheet font-semibold"
                      />
                    </td>
                  ) : (
                    <td key={sizes[i]} className={cn("px-1 py-1.5 text-center font-mono tabular-nums", v < 0 && "text-rose")}>
                      {/* a new row has no base value yet: show dashes, not -6 … 6 */}
                      {row.base === 0 ? <span className="text-muted">—</span> : fmtCm(v)}
                    </td>
                  ),
                )}
                <td className="border-l border-rule px-1 py-1.5">
                  <NumInput value={step} onValue={(n) => onPatch(row.id, { step: round2(n / k) })} label={`${who}: har o‘lchamga qadam, sm`} />
                </td>
                <td className="px-1 py-1.5">
                  <NumInput value={tol} onValue={(n) => onPatch(row.id, { tol: round2(n / k) })} label={`${who}: dopusk ±, sm`} />
                </td>
                <td className="py-1.5 pr-3 text-center print:hidden">
                  <button
                    type="button"
                    onClick={() => onRemove(row.id)}
                    aria-label={`${who} qatorini o‘chirish`}
                    title="Qatorni o‘chirish"
                    className="grid h-8 w-8 place-items-center rounded-full text-[17px] leading-none text-muted transition hover:bg-rose-soft hover:text-rose"
                  >
                    ×
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
