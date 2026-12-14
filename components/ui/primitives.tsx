import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn, initials } from "@/lib/format";
import { avatarPhoto } from "@/lib/photos";

// Server-safe UI primitives. Import from "@/components/ui/primitives".

/* ---------------- Button ---------------- */
type Variant = "solid" | "ghost" | "accent" | "soft" | "danger" | "plain";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background,color,transform,box-shadow] duration-150 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none";
const variants: Record<Variant, string> = {
  solid: "bg-ink text-sheet hover:opacity-90",
  ghost: "border border-rule bg-sheet text-ink hover:border-ink/40",
  accent: "bg-accent text-on-accent hover:opacity-90",
  soft: "bg-accent-soft text-accent hover:brightness-95",
  danger: "bg-rose text-sheet hover:opacity-90",
  plain: "text-accent hover:underline underline-offset-4 px-0!",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[12.5px]",
  md: "h-10 px-4 text-[13.5px]",
  lg: "h-12 px-6 text-[15px]",
};

export function buttonClass(variant: Variant = "solid", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "solid",
  size = "md",
  className,
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />;
}

export function ButtonLink({
  href,
  variant = "solid",
  size = "md",
  className,
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

/* ---------------- Chip ---------------- */
type Tone = "default" | "ok" | "accent" | "rose" | "warn" | "ink" | "outline";
const tones: Record<Tone, string> = {
  default: "border border-rule bg-sheet text-ink",
  outline: "border border-rule text-muted",
  ok: "bg-ok-soft text-ok font-semibold",
  accent: "bg-accent-soft text-accent font-semibold",
  rose: "bg-rose-soft text-rose font-semibold",
  warn: "bg-warn-soft text-warn font-semibold",
  ink: "bg-ink text-sheet",
};

export function Chip({ tone = "default", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] leading-none", tones[tone], className)}>
      {children}
    </span>
  );
}

/* ---------------- Match ring ---------------- */
export function Ring({ value, size = "md", suffix = "" }: { value: number; size?: "sm" | "md" | "lg"; suffix?: string }) {
  const dims = size === "sm" ? ["38px", "30px"] : size === "lg" ? ["60px", "48px"] : ["48px", "38px"];
  return (
    <div
      className="ring-match"
      role="img"
      aria-label={`Moslik ${value}%`}
      style={{ ["--p" as string]: value, ["--size" as string]: dims[0], ["--hole" as string]: dims[1] }}
    >
      <span className={size === "sm" ? "text-[11px]!" : size === "lg" ? "text-[14px]!" : ""}>
        {value}
        {suffix}
      </span>
    </div>
  );
}

/* ---------------- Avatar ---------------- */
/** Pass the user's `id` so a seeded persona shows their photo; the name only gives the initials. */
export function Avatar({ name, id, hue = 230, size = 40, className }: { name: string; id?: string; hue?: number; size?: number; className?: string }) {
  const photo = id ? avatarPhoto(id) : undefined;
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photo}
        alt=""
        aria-hidden
        width={size}
        height={size}
        loading="lazy"
        className={cn("inline-block flex-none rounded-full bg-paper object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const h2 = (hue + 110) % 360;
  const h3 = (hue + 200) % 360;
  return (
    <span
      aria-hidden
      className={cn("inline-grid flex-none place-items-center rounded-full font-display font-semibold text-white", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: `conic-gradient(from 200deg, hsl(${hue} 55% 38%), hsl(${h2} 50% 45%), hsl(${h3} 60% 55%), hsl(${hue} 55% 38%))`,
      }}
    >
      {initials(name)}
    </span>
  );
}

/* ---------------- Card ---------------- */
export function Card({ className, children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-2xl border border-rule bg-sheet", className)} {...rest}>
      {children}
    </div>
  );
}

/* ---------------- Page header ---------------- */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <p className="label mb-2 text-accent!">{eyebrow}</p>}
        <h1 className="display text-[34px] leading-[1.05] sm:text-[42px]">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/* ---------------- Section head ---------------- */
export function SectionHead({ title, action, className }: { title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3.5 mt-10 flex items-baseline justify-between gap-3", className)}>
      <h2 className="display text-[24px] leading-tight">{title}</h2>
      {action}
    </div>
  );
}

/* ---------------- Stat tile ---------------- */
export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ok" | "rose" | "accent" }) {
  return (
    <Card className="p-4">
      <p className="label">{label}</p>
      <p className="display mt-2 text-[32px] leading-none [font-variant-numeric:lining-nums_tabular-nums]">{value}</p>
      {hint && (
        <p className={cn("mt-2 text-[12.5px]", tone === "ok" ? "text-ok" : tone === "rose" ? "text-rose" : tone === "accent" ? "text-accent" : "text-muted")}>
          {hint}
        </p>
      )}
    </Card>
  );
}

/* ---------------- Empty state ---------------- */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="pattern-paper rounded-2xl border border-dashed border-rule px-6 py-12 text-center">
      <p className="display text-xl">{title}</p>
      {children && <p className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/* ---------------- Progress bar ---------------- */
export function Bar({ pct, tone = "accent" }: { pct: number; tone?: "accent" | "rose" | "ok" }) {
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-rule">
      <span
        className={cn("block h-full rounded-full", tone === "rose" ? "bg-rose" : tone === "ok" ? "bg-ok" : "bg-accent")}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
    </span>
  );
}

/* ---------------- Form fields ---------------- */
export const inputClass =
  "w-full rounded-xl border border-rule bg-paper px-3.5 py-2.5 text-[14.5px] text-ink placeholder:text-muted/70 outline-none transition focus:border-accent focus:bg-sheet focus:ring-2 focus:ring-accent/15";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("grid gap-1.5", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </label>
  );
}
