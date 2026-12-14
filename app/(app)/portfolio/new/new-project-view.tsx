"use client";

import Link from "next/link";
import { useDB } from "@/lib/db";
import { useRole } from "@/lib/session";
import { getDesigner } from "@/lib/queries";
import { PageHeader } from "@/components/ui/primitives";
import { NewProjectForm } from "@/components/portfolio/project-form";

export function NewProjectView() {
  const user = useRole("designer");
  const db = useDB();
  if (!user) return null;
  const d = getDesigner(user.id, db);

  return (
    <div className="rise">
      <nav aria-label="Yo‘l" className="mb-4 flex items-center gap-2 text-[13px] text-muted">
        <Link href={`/designers/view?slug=${user.slug}`} className="hover:text-ink">
          Mening portfolim
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink">Yangi karta</span>
      </nav>
      <PageHeader
        eyebrow="Jarayon kartasi"
        title={
          <>
            Ishni boshidan oxirigacha <em className="font-normal">isbot bilan</em> ko‘rsating
          </>
        }
        description="Bitta rasm emas — moodboard’dan lookbook’gacha 7 bosqich. Kompaniya natijani emas, jarayonni ko‘radi va sizga ishonadi."
      />
      <NewProjectForm designer={{ id: user.id, name: user.name, hue: user.hue, title: d?.profile.title ?? "Dizayner" }} />
    </div>
  );
}
