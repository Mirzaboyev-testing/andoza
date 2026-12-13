import type { Metadata } from "next";
import Link from "next/link";
import { readDB } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { getDesigner } from "@/lib/queries";
import { PageHeader } from "@/components/ui/primitives";
import { NewProjectForm } from "@/components/portfolio/project-form";

export const metadata: Metadata = { title: "Yangi jarayon kartasi" };

export default async function NewProjectPage() {
  const user = await requireRole("designer");
  const d = getDesigner(user.id, readDB());

  return (
    <div className="rise">
      <nav aria-label="Yo‘l" className="mb-4 flex items-center gap-2 text-[13px] text-muted">
        <Link href={`/designers/${user.slug}`} className="hover:text-ink">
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
      <NewProjectForm designer={{ name: user.name, hue: user.hue, title: d?.profile.title ?? "Dizayner" }} />
    </div>
  );
}
