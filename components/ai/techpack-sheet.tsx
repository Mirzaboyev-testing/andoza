import type { ReactNode } from "react";
import type { AiMeta, TechPack } from "@/lib/ai/contract";
import { estimateCostUsd, formatCost } from "@/lib/ai/client";
import { formatQty } from "@/lib/ai/draft";
import { SKILL_LABEL, STYLE_LABEL } from "@/lib/labels";
import { cn, dateUz } from "@/lib/format";
import type { Skill, Style } from "@/lib/types";
import { Chip } from "@/components/ui/primitives";

// Tech pack draft as a paper sheet (AI studiya). Presentational, printable:
// the page's print styles keep only `.ai-print`. No <header>/<aside>/<nav> inside,
// those tags are hidden when printing.

const cm = (n: number | null) => (n === null ? "—" : String(n).replace(".", ","));

function Block({ n, title, children, className }: { n: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("min-w-0 p-5 sm:p-7", className)} aria-label={title}>
      <h3 className="label mb-3 flex items-baseline gap-2">
        <span className="text-accent">{n}</span> {title}
      </h3>
      {children}
    </section>
  );
}

function None() {
  return <p className="text-[13.5px] text-muted">AI bu bo‘limni aniqlay olmadi.</p>;
}

export function MetaLine({ meta, className }: { meta: AiMeta; className?: string }) {
  const usd = estimateCostUsd(meta.model, meta.usage);
  const cost = usd === null ? null : formatCost(usd);
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted", className)}>
      <span className="font-semibold text-ink">
        ✦ Gemini · {meta.model}
        {meta.mock ? " · mock" : ""}
      </span>
      <span>{formatQty(meta.ms)} ms</span>
      {meta.usage && (
        <span>
          {formatQty(meta.usage.input)} → {formatQty(meta.usage.output)} token
        </span>
      )}
      {cost && (
        <span title="Taxminiy: Gemini Flash-Lite narxi va 1 $ ≈ 12 700 so‘m kursi bo‘yicha">
          ≈ {cost.usd} · ≈ {cost.som} (taxminiy)
        </span>
      )}
    </p>
  );
}

export function TechpackSheet({
  tp,
  meta,
  image,
  note,
  createdAt,
}: {
  tp: TechPack;
  meta: AiMeta;
  image?: string;
  note?: string;
  createdAt: string;
}) {
  const pct = Math.round(tp.confidence * 100);
  const styles = tp.styles.map((s) => STYLE_LABEL[s as Style] ?? s);
  const skills = tp.skills.map((s) => SKILL_LABEL[s as Skill] ?? s);

  if (!tp.isGarment) {
    return (
      <article className="ai-print overflow-hidden rounded-3xl border border-rule bg-sheet">
        <div className="pattern-paper grid gap-4 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8">
          <div>
            <p className="label">Tech pack qoralamasi</p>
            <h2 className="display mt-2 text-[28px] leading-tight">Bu rasmda kiyim topilmadi</h2>
            <p className="mt-2 max-w-xl text-[14.5px] text-muted">
              {tp.summary || "AI rasmda kiyim yoki eskizni ko‘rmadi."} Kiyim fotosi yoki qo‘lda chizilgan eskiz yuklang, yoki namunalardan birini
              bosing.
            </p>
          </div>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Yuklangan rasm" className="aspect-[3/4] w-24 rounded-xl border border-rule bg-paper object-cover sm:w-28" />
          )}
        </div>
        <div className="border-t border-rule bg-paper px-5 py-3 sm:px-8">
          <MetaLine meta={meta} />
        </div>
      </article>
    );
  }

  return (
    <article className="ai-print overflow-hidden rounded-3xl border border-rule bg-sheet" aria-labelledby="ai-tp-title">
      {/* title block */}
      <div className="grid gap-5 border-b border-rule p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-7">
        <div className="min-w-0">
          <p className="label flex flex-wrap items-center gap-x-2">
            <span>Tech pack qoralamasi</span>
            <span aria-hidden>·</span>
            <span>ANDOZA AI studiya</span>
            <span aria-hidden>·</span>
            <span>{dateUz(createdAt)}</span>
          </p>
          <h2 id="ai-tp-title" className="display mt-2 text-[28px] leading-[1.1] sm:text-[36px]">
            {tp.garment || tp.category || "Nomsiz kiyim"}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {tp.category && <Chip>{tp.category}</Chip>}
            {tp.season && <Chip className="font-mono">{tp.season}</Chip>}
            <Chip tone={pct >= 70 ? "ok" : pct >= 40 ? "warn" : "rose"}>AI ishonchi {pct}%</Chip>
          </div>
          {tp.summary && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink">{tp.summary}</p>}
          {note && <p className="mt-2 text-[13px] text-muted">Izoh: «{note}»</p>}
        </div>
        {image && (
          <figure className="w-28 justify-self-start sm:w-36 sm:justify-self-end">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Tahlil qilingan rasm" className="aspect-[3/4] w-full rounded-xl border border-rule bg-paper object-cover" />
            <figcaption className="label mt-1.5">Manba rasm</figcaption>
          </figure>
        )}
      </div>

      {/* silhouette + fabric */}
      <div className="grid md:grid-cols-2 md:divide-x md:divide-rule">
        <Block n="01" title="Siluet va uslub">
          {tp.silhouette ? <p className="text-[14.5px] leading-relaxed">{tp.silhouette}</p> : <None />}
          {styles.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {styles.map((s) => (
                <Chip key={s} tone="accent">
                  {s}
                </Chip>
              ))}
            </div>
          )}
        </Block>
        <Block n="02" title="Mato" className="border-t border-rule md:border-t-0">
          {tp.fabric.main ? (
            <p className="text-[15px] font-semibold leading-snug">
              {tp.fabric.main}
              {tp.fabric.weight && <span className="ml-2 font-mono text-[12px] font-normal text-muted">{tp.fabric.weight}</span>}
            </p>
          ) : (
            <None />
          )}
          {tp.fabric.alternatives.length > 0 && (
            <div className="mt-3">
              <p className="label mb-1.5">Muqobil</p>
              <div className="flex flex-wrap gap-1.5">
                {tp.fabric.alternatives.map((a) => (
                  <Chip key={a}>{a}</Chip>
                ))}
              </div>
            </div>
          )}
        </Block>
      </div>

      {/* colours + details */}
      <div className="grid border-t border-rule md:grid-cols-2 md:divide-x md:divide-rule">
        <Block n="03" title="Ranglar">
          {tp.colors.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3">
              {tp.colors.map((c, i) => (
                <li key={`${c.hex}-${i}`} className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden
                    className={cn("ai-swatch h-9 w-9 flex-none rounded-lg border border-rule", !c.hex && "pattern-paper")}
                    style={c.hex ? { backgroundColor: c.hex } : undefined}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold">{c.name || "Rang"}</span>
                    <span className="font-mono text-[11px] uppercase text-muted">{c.hex || "—"}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <None />
          )}
        </Block>
        <Block n="04" title="Detallar (zona bo‘yicha)" className="border-t border-rule md:border-t-0">
          {tp.details.length ? (
            <dl className="grid gap-2.5">
              {tp.details.map((d, i) => (
                <div key={`${d.zone}-${i}`} className="grid grid-cols-[92px_minmax(0,1fr)] gap-3">
                  <dt className="label pt-[3px]">{d.zone || "—"}</dt>
                  <dd className="text-[14px] leading-snug">{d.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <None />
          )}
        </Block>
      </div>

      {/* POM */}
      <Block n="05" title="O‘lchov nuqtalari (POM) · M o‘lcham, sm" className="border-t border-rule">
        {tp.pom.length ? (
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[420px] border-collapse text-[13.5px]">
              <caption className="sr-only">O‘lchov nuqtalari, M o‘lcham, santimetrda</caption>
              <thead>
                <tr className="border-b border-ink/70 text-left">
                  <th scope="col" className="label w-16 py-2 pr-3 font-medium">
                    Kod
                  </th>
                  <th scope="col" className="label py-2 pr-3 font-medium">
                    O‘lchov nuqtasi
                  </th>
                  <th scope="col" className="label w-20 py-2 pr-3 text-right font-medium">
                    M, sm
                  </th>
                  <th scope="col" className="label w-20 py-2 text-right font-medium">
                    Dopusk
                  </th>
                </tr>
              </thead>
              <tbody>
                {tp.pom.map((p, i) => (
                  <tr key={`${p.code}-${i}`} className="border-b border-rule last:border-0">
                    <td className="py-2 pr-3 font-mono text-[12px] text-muted">{p.code || "—"}</td>
                    <td className="py-2 pr-3">{p.name}</td>
                    <td className="py-2 pr-3 text-right font-mono font-semibold [font-variant-numeric:tabular-nums]">{cm(p.m)}</td>
                    <td className="py-2 text-right font-mono text-[12px] text-muted">{p.tolerance || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <None />
        )}
      </Block>

      {/* BOM */}
      <Block n="06" title="Materiallar ro‘yxati (BOM)" className="border-t border-rule">
        {tp.bom.length ? (
          <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[420px] border-collapse text-[13.5px]">
              <caption className="sr-only">Materiallar va furnitura</caption>
              <thead>
                <tr className="border-b border-ink/70 text-left">
                  <th scope="col" className="label py-2 pr-3 font-medium">
                    Material
                  </th>
                  <th scope="col" className="label py-2 pr-3 font-medium">
                    Tavsif
                  </th>
                  <th scope="col" className="label w-24 py-2 text-right font-medium">
                    Miqdor
                  </th>
                </tr>
              </thead>
              <tbody>
                {tp.bom.map((b, i) => (
                  <tr key={`${b.item}-${i}`} className="border-b border-rule last:border-0 align-top">
                    <td className="py-2 pr-3 font-semibold">{b.item}</td>
                    <td className="py-2 pr-3 text-muted">{b.spec || "—"}</td>
                    <td className="py-2 text-right font-mono text-[12.5px]">{b.qty || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <None />
        )}
      </Block>

      {/* construction + skills */}
      <div className="grid border-t border-rule md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:divide-x md:divide-rule">
        <Block n="07" title="Tikish ketma-ketligi">
          {tp.construction.length ? (
            <ol className="grid gap-2">
              {tp.construction.map((c, i) => (
                <li key={i} className="flex items-start gap-3 text-[14px] leading-snug">
                  <span className="mt-px grid h-5 w-5 flex-none place-items-center rounded-full border border-rule bg-paper font-mono text-[10px] font-semibold text-muted">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{c}</span>
                </li>
              ))}
            </ol>
          ) : (
            <None />
          )}
        </Block>
        <Block n="08" title="Dizaynerdan nima kerak" className="border-t border-rule md:border-t-0">
          {skills.length > 0 && (
            <>
              <p className="label mb-1.5">Ko‘nikmalar</p>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <Chip key={s} tone="accent">
                    {s}
                  </Chip>
                ))}
              </div>
            </>
          )}
          {tp.deliverables.length > 0 && (
            <>
              <p className="label mb-1.5 mt-4">Topshiriladigan ishlar</p>
              <div className="flex flex-wrap gap-1.5">
                {tp.deliverables.map((d) => (
                  <Chip key={d} tone="ink">
                    {d}
                  </Chip>
                ))}
              </div>
            </>
          )}
          {!skills.length && !tp.deliverables.length && <None />}
        </Block>
      </div>

      {/* open questions */}
      {tp.questions.length > 0 && (
        <Block n="09" title="Ishlab chiqarishdan oldin aniqlang" className="pattern-paper border-t border-rule">
          <ul className="grid gap-2">
            {tp.questions.map((q, i) => (
              <li key={i} className="flex items-start gap-3 text-[14px] leading-snug">
                <span className="mt-px grid h-5 w-5 flex-none place-items-center rounded-full bg-rose-soft font-mono text-[10.5px] font-bold text-rose" aria-hidden>
                  ?
                </span>
                <span className="min-w-0">{q}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {/* meta */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-rule bg-paper px-5 py-3 sm:px-7">
        <MetaLine meta={meta} />
        <p className="text-[11.5px] text-muted">AI qoralamasi: o‘lchamlarni konstruktor yoki texnolog tasdiqlaydi.</p>
      </div>
    </article>
  );
}
