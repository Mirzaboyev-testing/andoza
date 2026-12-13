"use client";

import { useState } from "react";
import { cn, shortHash } from "@/lib/format";
import { useToast } from "@/components/ui/toast";
import { Icon } from "@/components/shell/icons";
import { sha256Hex } from "./sha256";

// "Muhrni tekshirish": the browser hashes any file and compares it with the
// seals of this Process Card. Nothing is uploaded.

export type SealEntry = { label: string; num: string; sha256: string; when: string };
/** A known original to demo the check with: an uploaded file URL or the seed's sealed text. */
export type SealSample = { label: string; source: { kind: "url"; url: string } | { kind: "text"; text: string } };

type Result =
  | { state: "idle" }
  | { state: "hashing"; name: string }
  | { state: "done"; name: string; hash: string; match?: SealEntry }
  | { state: "error"; message: string };

export function SealVerifier({ seals, designer, sample }: { seals: SealEntry[]; designer: string; sample?: SealSample }) {
  const [res, setRes] = useState<Result>({ state: "idle" });
  const [over, setOver] = useState(false);

  async function check(name: string, bytes: () => Promise<ArrayBuffer | Uint8Array>) {
    setRes({ state: "hashing", name });
    try {
      const hash = await sha256Hex(await bytes());
      setRes({ state: "done", name, hash, match: seals.find((s) => s.sha256 === hash) });
    } catch {
      setRes({ state: "error", message: "Faylni o‘qib bo‘lmadi" });
    }
  }

  function onFile(file: File | undefined) {
    if (file) void check(file.name, () => file.arrayBuffer());
  }

  async function sampleBytes(tamper: boolean): Promise<Uint8Array> {
    if (!sample) return new Uint8Array();
    let bytes: Uint8Array;
    if (sample.source.kind === "url") {
      const r = await fetch(sample.source.url);
      if (!r.ok) throw new Error("fetch");
      bytes = new Uint8Array(await r.arrayBuffer());
    } else {
      bytes = new TextEncoder().encode(sample.source.text);
    }
    if (!tamper) return bytes;
    const copy = new Uint8Array(bytes.length + 1);
    copy.set(bytes);
    copy[bytes.length] = 0x20; // one extra byte: a single space
    return copy;
  }

  return (
    <div className="grid gap-4">
      <label
        htmlFor="seal-verify-file"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "grid cursor-pointer justify-items-center gap-2 rounded-2xl border-[1.5px] border-dashed px-5 py-6 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
          over ? "border-accent bg-accent-soft" : "pattern-paper border-rule hover:border-accent/60",
        )}
      >
        <input
          id="seal-verify-file"
          type="file"
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full border border-rule bg-sheet text-accent">
          <Icon name="search" size={18} />
        </span>
        <span className="text-[14.5px] font-semibold">Istalgan faylni tashlang yoki tanlang</span>
        <span className="text-[12px] text-muted">Fayl serverga yuborilmaydi — SHA-256 shu brauzerda hisoblanadi</span>
      </label>

      <div aria-live="polite">
        {res.state === "hashing" && (
          <div className="rounded-2xl border border-rule bg-paper px-4 py-3.5 text-[13.5px] text-muted">
            <span className="font-semibold text-ink">{res.name}</span> · hash hisoblanmoqda…
          </div>
        )}
        {res.state === "error" && <div className="rounded-2xl bg-rose-soft px-4 py-3.5 text-[13.5px] font-semibold text-rose">{res.message}</div>}
        {res.state === "done" &&
          (res.match ? (
            <div className="rise grid gap-2 rounded-2xl border border-ok/30 bg-ok-soft px-4 py-4 text-ok">
              <p className="display text-[22px] leading-tight">✓ Mos keldi</p>
              <p className="text-[13.5px] leading-relaxed text-ink">
                Bu fayl <b>{res.match.when}</b> da <b>{designer}</b> nomiga muhrlangan · «{res.match.num} {res.match.label}» bosqichi.
              </p>
              <p className="break-all font-mono text-[11px] text-ok/90">{res.hash}</p>
            </div>
          ) : (
            <div className="rise grid gap-2 rounded-2xl border border-rose/30 bg-rose-soft px-4 py-4 text-rose">
              <p className="display text-[22px] leading-tight">Mos kelmadi</p>
              <p className="text-[13.5px] leading-relaxed text-ink">
                «{res.name}» bu kartadagi {seals.length} ta muhrning hech biriga to‘g‘ri kelmaydi. Faylda bitta bayt o‘zgarsa ham, iz butunlay boshqacha bo‘ladi.
              </p>
              <p className="break-all font-mono text-[11px] text-rose/90">{res.hash}</p>
            </div>
          ))}
      </div>

      {sample && seals.length > 0 && (
        <div className="grid gap-2 border-t border-rule pt-4">
          <p className="label">Sinab ko‘ring · «{sample.label}» fayli</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void check(`${sample.label} · asl nusxa`, () => sampleBytes(false))}
              className="h-10 rounded-full border border-rule bg-sheet px-3 text-[12.5px] font-semibold transition hover:border-ok/50 hover:text-ok"
            >
              Asl nusxa
            </button>
            <button
              type="button"
              onClick={() => void check(`${sample.label} · 1 bayt o‘zgargan`, () => sampleBytes(true))}
              className="h-10 rounded-full border border-rule bg-sheet px-3 text-[12.5px] font-semibold transition hover:border-rose/50 hover:text-rose"
            >
              1 bayt o‘zgartirilgan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- copy a full hash ---------------- */

export function CopyHash({ value }: { value: string }) {
  const toast = useToast();
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setDone(true);
      toast(`SHA-256 nusxalandi · ${shortHash(value)}`, "ok");
      setTimeout(() => setDone(false), 1600);
    } catch {
      toast("Nusxalab bo‘lmadi", "error");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label="To‘liq hashni nusxalash"
      className={cn(
        "h-7 flex-none rounded-full border px-2.5 font-mono text-[11px] font-semibold transition",
        done ? "border-ok/40 bg-ok-soft text-ok" : "border-rule bg-sheet text-muted hover:border-ink/30 hover:text-ink",
      )}
    >
      {done ? "✓ Nusxa" : "Nusxalash"}
    </button>
  );
}
