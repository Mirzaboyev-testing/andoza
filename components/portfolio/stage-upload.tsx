"use client";

import { useEffect, useRef, useState } from "react";
import type { StageType } from "@/lib/types";
import { STAGE_FORMATS, STAGE_LABEL } from "@/lib/labels";
import { cn, shortHash } from "@/lib/format";
import { addStage } from "@/lib/actions/portfolio";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { Modal, useCloseModal } from "@/components/ui/modal";
import { Field, inputClass } from "@/components/ui/primitives";
import { MAX_UPLOAD_MB, STAGE_HINT, STAGE_NOTE_PLACEHOLDER, UPLOAD_ACCEPT } from "./options";
import { sha256Hex } from "./sha256";

type Picked = { name: string; size: number; isImage: boolean; preview?: string; hash?: string; error?: string };

function sizeLabel(n: number) {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function UploadForm({ projectId, type }: { projectId: string; type: StageType }) {
  const close = useCloseModal();
  const [picked, setPicked] = useState<Picked | null>(null);
  const inputId = `stage-file-${type}`;
  const inputRef = useRef<HTMLInputElement>(null);

  // React resets the form after the action runs; drop the stale preview with it.
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const onReset = () => setPicked(null);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  // free the preview URL when it changes or the modal closes
  useEffect(() => {
    const url = picked?.preview;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [picked?.preview]);

  async function onFile(file: File | undefined) {
    if (!file) return setPicked(null);
    const isImage = file.type.startsWith("image/");
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      return setPicked({ name: file.name, size: file.size, isImage, error: `Fayl ${MAX_UPLOAD_MB} MB dan katta` });
    }
    const preview = isImage ? URL.createObjectURL(file) : undefined;
    setPicked({ name: file.name, size: file.size, isImage, preview });
    const hash = await sha256Hex(await file.arrayBuffer());
    setPicked((p) => (p && p.name === file.name && p.size === file.size ? { ...p, hash } : p));
  }

  const ext = picked?.name.split(".").pop()?.toUpperCase() ?? "";

  return (
    <ActionForm action={addStage} onSuccess={close} className="grid gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="type" value={type} />

      <label
        htmlFor={inputId}
        className={cn(
          "group relative grid cursor-pointer place-items-center overflow-hidden rounded-2xl border-[1.5px] border-dashed text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
          picked?.error ? "border-rose bg-rose-soft" : picked ? "border-accent/50 bg-sheet" : "pattern-paper border-rule hover:border-accent/60",
          picked?.preview ? "min-h-[220px]" : "min-h-[176px]",
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          name="file"
          type="file"
          accept={UPLOAD_ACCEPT}
          required
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        {picked?.preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picked.preview} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        ) : null}
        {picked ? (
          <span
            className={cn(
              "pointer-events-none relative z-[1] m-3 grid gap-1 justify-self-stretch self-end rounded-xl px-3.5 py-2.5 text-left",
              picked.preview ? "bg-ink/80 text-sheet backdrop-blur" : "",
            )}
          >
            {!picked.preview && !picked.error && (
              <span className="mb-1 inline-flex w-fit rounded-md bg-ink px-2 py-1 font-mono text-[11px] font-semibold text-sheet">.{ext}</span>
            )}
            <span className="truncate text-[14px] font-semibold">{picked.name}</span>
            <span className={cn("font-mono text-[11.5px]", picked.preview ? "opacity-80" : picked.error ? "text-rose" : "text-muted")}>
              {picked.error ?? `${sizeLabel(picked.size)} · ${picked.hash ? `SHA-256 ${shortHash(picked.hash)}` : "hash hisoblanmoqda…"}`}
            </span>
          </span>
        ) : (
          <span className="pointer-events-none grid justify-items-center gap-2 px-6 py-8">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-[20px] leading-none text-sheet">+</span>
            <span className="text-[15px] font-semibold">Faylni tanlang yoki shu yerga tashlang</span>
            <span className="font-mono text-[11.5px] text-muted">
              Odatda {STAGE_FORMATS[type]} · JPG, PNG, PDF, DXF, ZPRJ, AI, SVG, DST · {MAX_UPLOAD_MB} MB gacha
            </span>
          </span>
        )}
      </label>

      <Field label="Izoh">
        <textarea
          id={`stage-note-${type}`}
          name="note"
          rows={2}
          maxLength={500}
          placeholder={STAGE_NOTE_PLACEHOLDER[type]}
          className={cn(inputClass, "resize-none")}
        />
      </Field>

      <div className="flex gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-[13px] text-accent">
        <span aria-hidden className="font-display text-[18px] leading-none">§</span>
        <p>
          Yuklash vaqti va faylning SHA-256 izi muallifligingiz muhriga yoziladi. Muhrlangan bosqich o‘zgartirilmaydi, xuddi shu faylni boshqa
          hech kim o‘z nomiga muhrlay olmaydi.
        </p>
      </div>

      <SubmitButton size="lg" pendingText="Muhrlanmoqda…">
        Yuklash va muhrlash
      </SubmitButton>
    </ActionForm>
  );
}

export function StageUploadButton({ projectId, type, index }: { projectId: string; type: StageType; index: number }) {
  return (
    <Modal
      title={`${String(index + 1).padStart(2, "0")} · ${STAGE_LABEL[type]}`}
      description={STAGE_HINT[type]}
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3 text-[12.5px] font-semibold text-sheet transition hover:opacity-90 active:scale-[.98]"
        >
          + Yuklash
        </button>
      )}
    >
      <UploadForm projectId={projectId} type={type} />
    </Modal>
  );
}
