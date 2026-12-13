import { ButtonLink } from "./primitives";

// Shared page states for the static build.

/** Suspense fallback for pages that read the URL (?id=…) or the browser store. */
export function PageLoading() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Yuklanmoqda">
      <span className="h-3 w-36 animate-pulse rounded-full bg-rule" />
      <span className="h-10 w-72 max-w-full animate-pulse rounded-xl bg-rule/70" />
      <span className="mt-3 h-56 w-full animate-pulse rounded-3xl bg-rule/50" />
    </div>
  );
}

/** Replaces notFound() in client views. */
export function NotFoundView({
  title = "Sahifa topilmadi",
  text = "Havola eskirgan yoki bu ma’lumot sizning demo nusxangizda yo‘q.",
  href = "/dashboard",
  cta = "Bosh sahifaga",
}: {
  title?: string;
  text?: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="pattern-paper rounded-3xl border border-dashed border-rule px-6 py-16 text-center">
      <p className="label">404</p>
      <h1 className="display mt-2 text-[34px] leading-tight">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">{text}</p>
      <div className="mt-6 flex justify-center">
        <ButtonLink href={href}>{cta}</ButtonLink>
      </div>
    </div>
  );
}
