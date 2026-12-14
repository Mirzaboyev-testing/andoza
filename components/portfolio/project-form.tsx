"use client";

import { useState } from "react";
import type { ArtVariant } from "@/lib/types";
import { CATEGORIES, STAGE_FORMATS, STAGE_LABEL, STAGE_ORDER } from "@/lib/labels";
import { cn } from "@/lib/format";
import { createProject } from "@/lib/actions/portfolio";
import { Art } from "@/components/art/art";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Avatar, Chip, Field, inputClass } from "@/components/ui/primitives";
import { COVER_OPTIONS, SEASONS, SEASON_LABEL, type Season } from "./options";

export function NewProjectForm({ designer }: { designer: { id?: string; name: string; hue: number; title: string } }) {
  const [title, setTitle] = useState("");
  const [season, setSeason] = useState<Season>("SS27");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [fabric, setFabric] = useState("");
  const [client, setClient] = useState("");
  const [summary, setSummary] = useState("");
  const [cover, setCover] = useState<ArtVariant>("studio");

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
      <ActionForm action={createProject} className="grid content-start gap-6">
        <section className="grid gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
          <p className="label">01 · Loyiha</p>
          <Field label="Nomi">
            <input
              id="pf-title"
              name="title"
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: Atlas trench"
              className={cn(inputClass, "font-display text-[20px]")}
            />
          </Field>

          <fieldset className="grid gap-2">
            <legend className="label mb-1.5">Mavsum</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SEASONS.map((s) => (
                <label
                  key={s}
                  htmlFor={`pf-season-${s}`}
                  className="grid cursor-pointer gap-0.5 rounded-xl border border-rule bg-paper px-3 py-2.5 transition hover:border-ink/30 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-sheet has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
                >
                  <input
                    id={`pf-season-${s}`}
                    type="radio"
                    name="season"
                    value={s}
                    checked={season === s}
                    onChange={() => setSeason(s)}
                    className="sr-only"
                  />
                  <span className="font-mono text-[14px] font-semibold">{s}</span>
                  <span className="text-[11.5px] opacity-75">{SEASON_LABEL[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Toifa">
              <select id="pf-category" name="category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Mato">
              <input
                id="pf-fabric"
                name="fabric"
                maxLength={80}
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="Masalan: Merino jun"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Buyurtmachi (ixtiyoriy)" hint="Shaxsiy loyiha bo‘lsa, bo‘sh qoldiring">
            <input
              id="pf-client"
              name="client"
              maxLength={80}
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Masalan: Bahor Tekstil"
              className={inputClass}
            />
          </Field>

          <Field label="Qisqacha">
            <textarea
              id="pf-summary"
              name="summary"
              rows={3}
              maxLength={600}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Vazifa nima edi, qanday hal qildingiz, natija (masalan: fabrikada 300 dona tikildi)."
              className={cn(inputClass, "resize-none")}
            />
          </Field>
        </section>

        <section className="grid gap-4 rounded-2xl border border-rule bg-sheet p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="label">02 · Muqova</p>
            <p className="text-[12.5px] text-muted">Keyin lookbook suratingiz bilan almashadi</p>
          </div>
          <fieldset>
            <legend className="sr-only">Muqova suratini tanlang</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
              {COVER_OPTIONS.map((o) => (
                <label
                  key={o.variant}
                  htmlFor={`pf-cover-${o.variant}`}
                  className="group grid cursor-pointer gap-1.5 rounded-2xl p-1 ring-1 ring-transparent transition hover:ring-rule has-[:checked]:bg-accent-soft has-[:checked]:ring-2 has-[:checked]:ring-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/50"
                >
                  <input
                    id={`pf-cover-${o.variant}`}
                    type="radio"
                    name="cover"
                    value={o.variant}
                    checked={cover === o.variant}
                    onChange={() => setCover(o.variant)}
                    className="sr-only"
                  />
                  <Art variant={o.variant} className="aspect-square rounded-xl" />
                  <span className="truncate px-1 pb-0.5 text-center text-[11.5px] font-medium text-muted group-has-[:checked]:text-accent">{o.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-muted">Karta ochilgach bosqichlarni istalgan tartibda yuklaysiz.</p>
          <SubmitButton size="lg" pendingText="Ochilmoqda…">
            Kartani ochish →
          </SubmitButton>
        </div>
      </ActionForm>

      {/* live preview */}
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <p className="label mb-3">Ko‘rinishi</p>
        <div className="overflow-hidden rounded-2xl border border-rule bg-sheet shadow-soft">
          <Art variant={cover} label={title.trim() || "Loyiha nomi"} sub={`${season} · ${category}`} className="aspect-[4/3]" />
          <div className="grid gap-3.5 p-4">
            <div className="flex flex-wrap gap-1.5">
              <Chip tone="outline">{category}</Chip>
              {fabric.trim() && <Chip tone="outline">{fabric.trim()}</Chip>}
              {client.trim() && <Chip tone="accent">{client.trim()}</Chip>}
            </div>
            <div className="flex items-center gap-2.5">
              <Avatar name={designer.name} id={designer.id} hue={designer.hue} size={30} />
              <p className="min-w-0 truncate text-[13px]">
                <b>{designer.name}</b> <span className="text-muted">· {designer.title}</span>
              </p>
            </div>
            <div className="border-t border-rule pt-3.5">
              <div className="mb-2.5 flex items-baseline justify-between">
                <p className="display text-[26px] leading-none">
                  0 <span className="text-[16px] text-muted">/ 7</span>
                </p>
                <p className="label">bosqich muhrlangan</p>
              </div>
              <ol className="grid gap-1.5">
                {STAGE_ORDER.map((t, i) => (
                  <li key={t} className="flex items-center gap-2.5 text-[13px]">
                    <span className="grid h-6 w-6 flex-none place-items-center rounded-full border border-dashed border-ink/30 font-mono text-[10.5px] text-muted">
                      {i + 1}
                    </span>
                    <span className="flex-1">{STAGE_LABEL[t]}</span>
                    <span className="font-mono text-[11px] text-muted">{STAGE_FORMATS[t]}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
          Har bosqich fayli yuklanganda vaqt va SHA-256 izi bilan muhrlanadi. To‘liq kartalar buyurtmalarda moslik foizini oshiradi.
        </p>
      </aside>
    </div>
  );
}
