import { StageThumb } from "@/components/art/art";
import { ButtonLink } from "@/components/ui/primitives";

export default function ProjectNotFound() {
  return (
    <div className="rise mx-auto grid max-w-xl justify-items-center gap-5 py-10 text-center">
      <div className="grid w-full max-w-sm grid-cols-3 gap-2">
        <StageThumb type="sketch" className="aspect-[3/4]" />
        <div className="pattern-paper aspect-[3/4] rounded-xl border-[1.5px] border-dashed border-rule" />
        <div className="pattern-paper aspect-[3/4] rounded-xl border-[1.5px] border-dashed border-rule" />
      </div>
      <p className="label text-accent!">404 · Jarayon kartasi</p>
      <h1 className="display text-[38px] leading-tight">Bu karta topilmadi</h1>
      <p className="max-w-sm text-[15px] text-muted">Loyiha o‘chirilgan yoki havola noto‘g‘ri. Dizaynerlar profilidan boshqa kartalarni ko‘ring.</p>
      <ButtonLink href="/designers">Dizaynerlar katalogi</ButtonLink>
    </div>
  );
}
