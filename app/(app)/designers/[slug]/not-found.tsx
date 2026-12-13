import { Art } from "@/components/art/art";
import { ButtonLink } from "@/components/ui/primitives";

export default function DesignerNotFound() {
  return (
    <div className="rise mx-auto grid max-w-xl justify-items-center gap-5 py-10 text-center">
      <div className="grid w-full grid-cols-3 gap-1.5">
        <Art variant="paper" className="aspect-[3/4] rounded-2xl" />
        <Art variant="linen" className="aspect-[3/4] rounded-2xl opacity-70" />
        <Art variant="paper" className="aspect-[3/4] rounded-2xl opacity-40" />
      </div>
      <p className="label text-accent!">404 · Profil</p>
      <h1 className="display text-[38px] leading-tight">Bunday dizayner topilmadi</h1>
      <p className="max-w-sm text-[15px] text-muted">Havola eskirgan yoki profil nomi o‘zgargan bo‘lishi mumkin. Katalogdan qidirib ko‘ring.</p>
      <ButtonLink href="/designers">Dizaynerlar katalogi</ButtonLink>
    </div>
  );
}
