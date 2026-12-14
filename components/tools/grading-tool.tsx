"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/format";
import { STORAGE_NS } from "@/lib/env";
import {
  AI_POM_KEY,
  DEFAULT_PRESET,
  PRESETS,
  PRESET_IDS,
  SIZE_SYSTEMS,
  SIZE_SYSTEM_IDS,
  gradeGrid,
  guessRule,
  isPresetId,
  nextCode,
  presetRows,
  rebase,
  rowsFromAi,
  sizeRange,
  slugify,
  toCsv,
  toTsv,
  type PomRow,
  type PresetId,
  type SizeSystemId,
} from "@/lib/grading";
import { Button, Card, Chip, Field, inputClass } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { Icon } from "@/components/shell/icons";
import { GradingTable } from "./grading-table";

// /grading tool: garment preset → size range → editable grade rules → CSV / print / TSV copy.
// Opens with (1) rows the AI tech pack left in sessionStorage, else (2) ?preset=, else
// (3) the visitor's last draft (localStorage), else the default preset.

type Source = PresetId | "ai";
type State = { source: Source; system: SizeSystemId; from: string; to: string; base: string; half: boolean; rows: PomRow[] };

const DRAFT_KEY = `${STORAGE_NS}:grading:v1`;

function fromPreset(id: PresetId): State {
  const p = PRESETS[id];
  const sys = SIZE_SYSTEMS[p.system];
  return { source: id, system: p.system, from: sys.sizes[0]!, to: sys.sizes.at(-1)!, base: sys.base, half: Boolean(p.half), rows: presetRows(id) };
}

function fromAi(rows: PomRow[]): State {
  const sys = SIZE_SYSTEMS.letter;
  return { source: "ai", system: "letter", from: sys.sizes[0]!, to: sys.sizes.at(-1)!, base: sys.base, half: false, rows };
}

const okNum = (n: unknown) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 9999;
const isRow = (r: unknown): r is PomRow => {
  const x = r as PomRow | null;
  return Boolean(x) && typeof x!.id === "string" && typeof x!.code === "string" && typeof x!.name === "string" && okNum(x!.base) && okNum(x!.step) && okNum(x!.tol);
};

function readDraft(): State | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Partial<State> | null;
    if (!d || typeof d !== "object") return null;
    const source = d.source === "ai" || isPresetId(d.source) ? d.source : null;
    const system = SIZE_SYSTEM_IDS.find((s) => s === d.system);
    if (!source || !system || !Array.isArray(d.rows)) return null;
    const sizes = SIZE_SYSTEMS[system].sizes;
    const { from, to, base } = d;
    if (typeof from !== "string" || typeof to !== "string" || typeof base !== "string" || ![from, to, base].every((s) => sizes.includes(s))) return null;
    return { source, system, from, to, base, half: d.half === true, rows: d.rows.filter(isRow).slice(0, 60) };
  } catch {
    return null;
  }
}

function initialState(preset: string | null): State {
  if (typeof window === "undefined") return fromPreset(DEFAULT_PRESET);
  let aiRaw: string | null = null;
  try {
    aiRaw = sessionStorage.getItem(AI_POM_KEY);
  } catch {
    /* storage blocked: no AI rows */
  }
  const ai = rowsFromAi(aiRaw);
  if (ai) return fromAi(ai);
  const draft = readDraft();
  // a ?preset= link opens that preset fresh, unless the draft is the same preset (a reload keeps the edits)
  if (isPresetId(preset)) return draft?.source === preset ? draft : fromPreset(preset);
  return draft ?? fromPreset(DEFAULT_PRESET);
}

/** Keep the base size inside [from, to]; moving it re-bases the rows so the chart does not change. */
function withRange(s: State, from: string, to: string): State {
  const all = SIZE_SYSTEMS[s.system].sizes;
  let fi = all.indexOf(from);
  let ti = all.indexOf(to);
  if (fi > ti) [fi, ti] = [ti, fi];
  const bi = all.indexOf(s.base);
  const nb = Math.min(Math.max(bi, fi), ti);
  return { ...s, from: all[fi]!, to: all[ti]!, base: all[nb]!, rows: nb === bi ? s.rows : rebase(s.rows, nb - bi) };
}

export function GradingTool({ preset }: { preset: string | null }) {
  const toast = useToast();
  const [state, setState] = useState<State>(() => initialState(preset));
  const [focusId, setFocusId] = useState<string>();
  const [copied, setCopied] = useState(false);

  // The AI hand-off is read once (the initializer above), then cleared.
  useEffect(() => {
    try {
      sessionStorage.removeItem(AI_POM_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  // Per-visitor draft, so a reload keeps the edits.
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
    } catch {
      /* private mode: work without a draft */
    }
  }, [state]);

  const { source, system, from, to, base, half, rows } = state;
  const all = SIZE_SYSTEMS[system].sizes;
  const range = sizeRange(system, from, to);
  const grid = gradeGrid(rows, range, base, half);
  const title = source === "ai" ? "AI tech pack" : PRESETS[source].label;
  const baseAt = all.indexOf(base);

  const setRows = (fn: (rows: PomRow[]) => PomRow[]) => setState((s) => ({ ...s, rows: fn(s.rows) }));

  function patch(id: string, p: Partial<PomRow>) {
    setRows((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...p };
        if (r.auto && ("step" in p || "tol" in p)) next.auto = false;
        else if (r.auto && typeof p.name === "string") {
          const g = guessRule(p.name);
          Object.assign(next, { step: g.step, tol: g.tol, girth: g.girth });
        }
        return next;
      }),
    );
  }

  function addRow() {
    const id = `c-${Date.now().toString(36)}`;
    setRows((rs) => [...rs, { id, code: nextCode(rs), name: "", base: 0, step: 0, tol: 0.5, auto: true }]);
    setFocusId(id);
  }

  function setBase(next: string) {
    setState((s) => {
      const sizes = SIZE_SYSTEMS[s.system].sizes;
      const ni = sizes.indexOf(next);
      // a base outside the shown range widens the range
      const from = sizes[Math.min(ni, sizes.indexOf(s.from))]!;
      const to = sizes[Math.max(ni, sizes.indexOf(s.to))]!;
      return { ...s, from, to, base: next, rows: rebase(s.rows, ni - sizes.indexOf(s.base)) };
    });
  }

  function setSystem(id: SizeSystemId) {
    const sys = SIZE_SYSTEMS[id];
    setState((s) => ({ ...s, system: id, from: sys.sizes[0]!, to: sys.sizes.at(-1)!, base: sys.base }));
  }

  function downloadCsv() {
    const blob = new Blob([toCsv(grid, half)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `grading-${slugify(title)}-${base}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("CSV yuklab olindi: Excel’da o‘zbekcha harflar bilan ochiladi", "ok");
  }

  async function copyTsv() {
    const text = toTsv(grid, half);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast("Jadval nusxalandi: tech pack varag‘iga Ctrl+V bilan joylang", "ok");
    } catch {
      toast("Nusxalab bo‘lmadi", "error");
    }
  }

  const empty = rows.length === 0;

  return (
    <div className="grid gap-5">
      {/* ---------- settings ---------- */}
      <Card className="grid gap-4 p-4 sm:p-5 print:hidden">
        <div className="grid grid-cols-3 items-end gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <Field label="Kiyim turi" className="col-span-3 lg:col-span-1">
            <select
              value={source}
              onChange={(e) => isPresetId(e.target.value) && setState(fromPreset(e.target.value))}
              className={inputClass}
            >
              {source === "ai" && <option value="ai">AI tech pack’dan</option>}
              {PRESET_IDS.map((id) => (
                <option key={id} value={id}>
                  {PRESETS[id].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Asosiy o‘lcham">
            <select value={base} onChange={(e) => setBase(e.target.value)} className={inputClass}>
              {all.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Qator boshi">
            <select value={from} onChange={(e) => setState((s) => withRange(s, e.target.value, s.to))} className={inputClass}>
              {all.slice(0, baseAt + 1).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Qator oxiri">
            <select value={to} onChange={(e) => setState((s) => withRange(s, s.from, e.target.value))} className={inputClass}>
              {all.slice(baseAt).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <fieldset className="min-w-0">
            <legend className="label mb-2">O‘lcham tizimi</legend>
            <div className="flex flex-wrap gap-1.5">
              {SIZE_SYSTEM_IDS.map((id) => {
                const on = system === id;
                return (
                  <label
                    key={id}
                    className={cn(
                      "flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                      on ? "bg-ink text-sheet" : "border border-rule text-muted hover:border-ink/30 hover:text-ink",
                    )}
                  >
                    <input type="radio" name="grading-system" value={id} checked={on} onChange={() => setSystem(id)} className="sr-only" />
                    {SIZE_SYSTEMS[id].label}
                    <span className="font-mono text-[11px] opacity-70">{SIZE_SYSTEMS[id].hint}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label
            className={cn(
              "flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
              half ? "border-accent/40 bg-accent-soft text-accent" : "border-rule text-muted hover:border-ink/30 hover:text-ink",
            )}
          >
            <input type="checkbox" className="sr-only" checked={half} onChange={(e) => setState((s) => ({ ...s, half: e.target.checked }))} />
            <span aria-hidden className={cn("h-2 w-2 flex-none rounded-full", half ? "bg-accent" : "bg-rule")} />
            ½ aylana (yarim o‘lcham)
          </label>
        </div>
      </Card>

      {/* ---------- the chart (the only thing that prints) ---------- */}
      <Card className="grading-print overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 pb-3 pt-4 sm:px-5">
          <div className="min-w-0">
            <p className="label">ANDOZA · o‘lcham jadvali · sm</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="display text-[24px] leading-tight">{title}</h2>
              {source === "ai" && (
                <Chip tone="accent" className="print:hidden">
                  <Icon name="spark" size={14} /> AI tech pack’dan olindi
                </Chip>
              )}
            </div>
            <p className="mt-1 font-mono text-[11.5px] text-muted">
              {rows.length} nuqta · {range.length} o‘lcham ({range[0]}–{range.at(-1)}) · asos {base}
              {half ? " · aylanalar ½" : ""}
              <span className="sm:hidden"> · jadval yon tomonga suriladi →</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="solid" size="sm" onClick={downloadCsv} disabled={empty}>
              CSV yuklab olish
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void copyTsv()} disabled={empty}>
              {copied ? "✓ Nusxalandi" : "Tech pack’ga nusxa"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => window.print()} disabled={empty}>
              Chop etish
            </Button>
          </div>
        </div>

        <div className="border-t border-rule">
          <GradingTable grid={grid} half={half} focusId={focusId} onPatch={patch} onRemove={(id) => setRows((rs) => rs.filter((r) => r.id !== id))} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule px-4 py-3 sm:px-5 print:hidden">
          <Button variant="soft" size="sm" onClick={addRow}>
            + O‘lchov nuqtasi qo‘shish
          </Button>
          {source !== "ai" && (
            <Button variant="plain" size="sm" onClick={() => setState(fromPreset(source))}>
              Shablon qiymatlariga qaytarish
            </Button>
          )}
        </div>
        <p className="hidden border-t border-rule px-5 py-2 text-[11px] text-muted print:block">
          Qadam: qo‘shni ikki o‘lcham orasidagi farq. Qiymatlar fabrika tomonidan tasdiqlanadi.
        </p>
      </Card>

      <p className="max-w-3xl text-[12.5px] leading-relaxed text-muted print:hidden">
        Asosiy ustun, qadam va dopusk tahrirlanadi, qolgan kataklar o‘zi hisoblanadi. Qadam: qatordagi qo‘shni ikki o‘lcham orasidagi farq. Shablon
        qiymatlari sanoatda keng tarqalgan boshlang‘ich qoidalar: kesishdan oldin fabrika ularni o‘z bazaviy andozasi va matosi bo‘yicha tasdiqlaydi.
      </p>
    </div>
  );
}
