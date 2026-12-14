import type { ParsedBrief } from "@/lib/ai/types";
import { Chip } from "@/components/ui/primitives";

// Which engine read the Smart Brief sentence: Gemini (model · time) or the offline
// parser, with the reason when the AI was tried and the offline parser took over.

function duration(ms: number): string {
  return `${Math.max(1, Math.round(ms)).toLocaleString("ru-RU").replace(/\s/g, " ")} ms`;
}

export function AiSourceChip({ parsed, className }: { parsed: ParsedBrief; className?: string }) {
  const gemini = parsed.source === "gemini";
  return (
    <div className={className} role="status">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Chip tone={gemini ? "accent" : "outline"} className="max-w-full font-mono text-[11px]!">
          <span className="truncate">{gemini ? `✦ Gemini · ${parsed.model ?? "AI"} · ${duration(parsed.ms)}` : "Offline parser"}</span>
        </Chip>
        {!gemini && parsed.fallbackReason && (
          <span className="min-w-0 text-[12.5px] text-muted">
            <span className="font-semibold text-warn">AI ishlatilmadi:</span> {parsed.fallbackReason}
          </span>
        )}
      </div>
    </div>
  );
}
