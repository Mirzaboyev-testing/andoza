import type { ArtVariant, StageType } from "@/lib/types";
import { cn } from "@/lib/format";
import { artPhoto, photoFocus, photoUrl, seedIndex } from "@/lib/photos";

// Covers: real photos (lib/photos.ts) picked per variant + seed. The CSS fabric
// and SVG silhouette stay underneath as the loading state and as a fallback.
// <IkatDefs /> must be rendered once per page (the app shell does this).

export function IkatDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <defs>
        <pattern id="ikatP" width="24" height="44" patternUnits="userSpaceOnUse">
          <rect width="24" height="44" fill="#2B3990" />
          <path d="M0 0h7l4 11-4 11 4 11-4 11H0z" fill="#B03069" />
          <path d="M12 0h5l-3 11 3 11-3 11 3 11h-5l3-11-3-11 3-11z" fill="#E8B63A" />
          <path d="M19 0h5v44h-5l2-11-2-11 2-11z" fill="#F2EBDD" />
        </pattern>
      </defs>
    </svg>
  );
}

function Coat() {
  return (
    <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <path d="M50 128v10M41 138h18" stroke="#6B604E" strokeWidth="2" fill="none" />
      <path d="M38 16c4 5 20 5 24 0l14 8 6 36-8 2-4-20 3 88H27l3-88-4 20-8-2 6-36z" fill="#2B3990" />
      <path d="M50 22v100" stroke="rgba(255,255,255,.28)" strokeWidth="1" />
      <path d="M32 66h36" stroke="rgba(0,0,0,.28)" strokeWidth="3" />
      <path d="M44 16l6 10 6-10" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.2" />
    </svg>
  );
}

function IkatDress() {
  return (
    <svg viewBox="0 0 80 120" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <path d="M31 12c3 4 15 4 18 0l9 6-5 16 4 10 13 68H10l13-68 4-10-5-16z" fill="url(#ikatP)" />
      <path d="M27 44h26" stroke="rgba(0,0,0,.25)" strokeWidth="2" />
    </svg>
  );
}

function Trio() {
  return (
    <svg viewBox="0 0 150 100" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <path d="M30 18c2 3 10 3 12 0l7 4-4 11 3 7 9 50H17l9-50 3-7-4-11z" fill="#2B3990" />
      <path d="M69 14c2 3 10 3 12 0l7 4-4 12 3 7 10 53H57l10-53 3-7-4-12z" fill="url(#ikatP)" />
      <path d="M108 18c2 3 10 3 12 0l7 4-4 11 3 7 9 50H95l9-50 3-7-4-11z" fill="#B03069" />
    </svg>
  );
}

function Flat() {
  return (
    <svg viewBox="0 0 80 120" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <g fill="none" stroke="#23252E" strokeWidth="1" strokeLinejoin="round">
        <path d="M28 20l12 5 12-5 16 8-6 12-8-4v34H26V36l-8 4-6-12z" />
        <path d="M40 25v45" />
        <path d="M28 80l12 5 12-5 8 4-3 6-5-2v20H28V88l-5 2-3-6z" strokeDasharray="2 2" />
      </g>
      <g fill="#23252E">
        <circle cx="40" cy="36" r="1.2" />
        <circle cx="40" cy="46" r="1.2" />
        <circle cx="40" cy="56" r="1.2" />
      </g>
    </svg>
  );
}

function LookMark({ text }: { text: string }) {
  return (
    <span className="absolute inset-0 grid place-items-center font-display text-[26px] italic tracking-wide text-white">{text}</span>
  );
}

/** A named photo from public/images/photos, or (with `url`) an uploaded image. */
function Photo({ name, url, alt = "" }: { name: string; url?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url ?? photoUrl(name)}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 h-full w-full object-cover"
      style={{ objectPosition: url ? "50% 35%" : photoFocus(name) }}
    />
  );
}

/**
 * <Art variant="ikatDress" seed={project.id} label="Atlas ko‘ylak" sub="SS27" className="aspect-[4/3] rounded-xl" />
 * Size it with className (aspect ratio or height). Caption shows only when label is given.
 * `seed` picks one photo from the variant's pool, `src` names one exactly (`src=""` = the drawing),
 * `image` shows an uploaded image URL; `photo={false}` keeps the drawing.
 */
export function Art({
  variant,
  label,
  sub,
  className,
  look = "AW26",
  seed,
  photo = true,
  src,
  image,
}: {
  variant: ArtVariant;
  label?: string;
  sub?: string;
  className?: string;
  look?: string;
  seed?: string;
  photo?: boolean;
  /** exact photo name from public/images/photos (overrides the pool); "" = the drawing */
  src?: string;
  /** uploaded image URL (e.g. the newest stage file); overrides src and the pool */
  image?: string;
}) {
  const url = photo ? image : undefined;
  const pic = photo ? (src ?? artPhoto(variant, seed ?? label ?? "")) : undefined;
  const shown = Boolean(url) || Boolean(pic);
  const shade = Boolean(label) && (shown || variant !== "paper");
  return (
    <figure className={cn("art", `art-${variant}`, shown && "art-photo", shade && "art-shade", "m-0", className)}>
      {url || pic ? (
        <Photo name={pic ?? ""} url={url} alt={label ?? ""} />
      ) : (
        <>
          {variant === "studio" && <Coat />}
          {variant === "ikatDress" && <IkatDress />}
          {variant === "trio" && <Trio />}
          {variant === "paper" && <Flat />}
          {variant === "look" && <LookMark text={look} />}
        </>
      )}
      {label && (
        <figcaption className="art-caption">
          {sub && <small>{sub}</small>}
          {label}
        </figcaption>
      )}
    </figure>
  );
}

/* ---------------- Process-card stage thumbnails ---------------- */

const ink = "#23252E";

function StageSvg({ type }: { type: StageType }) {
  switch (type) {
    case "sketch":
      return (
        <svg viewBox="0 0 60 80" aria-hidden>
          <path d="M24 8c2 3 10 3 12 0l7 4-4 12 3 8 8 42H10l8-42 3-8-4-12z" fill="none" stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M19 34h22" stroke="#B03069" strokeWidth="1" strokeDasharray="2 2" />
        </svg>
      );
    case "flat":
      return (
        <svg viewBox="0 0 80 60" aria-hidden>
          <g fill="none" stroke={ink} strokeWidth="1.1" strokeLinejoin="round">
            <path d="M28 6l12 5 12-5 16 8-6 12-8-4v34H26V22l-8 4-6-12z" />
            <path d="M40 11v45" />
          </g>
          <g fill={ink}>
            <circle cx="40" cy="22" r="1.2" />
            <circle cx="40" cy="32" r="1.2" />
            <circle cx="40" cy="42" r="1.2" />
          </g>
        </svg>
      );
    case "pattern":
      return (
        <svg viewBox="0 0 80 60" aria-hidden>
          <path d="M6 8h26l4 10-2 34H8z" fill="#E4E7F6" stroke={ink} strokeWidth="1.1" />
          <path d="M10 12h19l3 7-2 29H12z" fill="none" stroke={ink} strokeWidth=".7" strokeDasharray="2 2" />
          <path d="M44 8h28l-2 44H46z" fill="#E4E7F6" stroke={ink} strokeWidth="1.1" />
          <path d="M58 14v32M55 17l3-3 3 3M55 43l3 3 3-3" fill="none" stroke={ink} strokeWidth=".8" />
          <path d="M33 30h3M44 30h3" stroke="#B03069" strokeWidth="1.4" />
        </svg>
      );
    case "sample":
      return (
        <svg viewBox="0 0 60 80" aria-hidden>
          <path d="M30 6a4 4 0 1 1 4 4c-2 1-4 2-4 4" fill="none" stroke="#5A503F" strokeWidth="1.2" />
          <path d="M10 22l20-9 20 9" fill="none" stroke="#5A503F" strokeWidth="1.2" />
          <path d="M24 18c2 3 10 3 12 0l7 4-3 10 2 6 7 36H11l7-36 2-6-3-10z" fill="#2B3990" />
        </svg>
      );
    default:
      return null;
  }
}

/** Fabric swatches drawn when a moodboard has no photo of its own. */
const MOOD_SWATCHES: ArtVariant[] = ["ikat", "linen", "silk", "weave"];

/**
 * Thumbnail for a Process Card stage. Shows the uploaded image when there is one,
 * then the stage's own seeded photo(s) (`photos`), otherwise a drawing typical
 * for that stage. It never borrows a photo from a shared pool, so one card's
 * sample or lookbook never shows up on another designer's card.
 */
export function StageThumb({
  type,
  fileUrl,
  isImage,
  fileName,
  className,
  seed,
  photos,
}: {
  type: StageType;
  fileUrl?: string;
  isImage?: boolean;
  fileName?: string;
  className?: string;
  /** project id: varies the drawn moodboard swatches between cards */
  seed?: string;
  /** Stage.photos: 1 photo for a stage, up to 4 for a moodboard */
  photos?: string[];
}) {
  const box = cn("relative overflow-hidden rounded-xl border border-rule", className);
  if (fileUrl && isImage) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={fileUrl} alt={fileName ?? type} className={cn(box, "object-cover")} />;
  }
  if (fileUrl) {
    const ext = (fileName?.split(".").pop() ?? "FAYL").toUpperCase();
    return (
      <div className={cn(box, "art-paper grid place-items-center")}>
        <span className="rounded-md bg-ink px-2 py-1 font-mono text-[11px] font-semibold text-sheet">.{ext}</span>
      </div>
    );
  }
  const own = (photos ?? []).filter(Boolean);
  if (type === "moodboard") {
    const shift = seed ? seedIndex(seed, MOOD_SWATCHES.length) : 0;
    return (
      <div className={cn(box, "grid grid-cols-2 grid-rows-2 gap-[3px] bg-sheet p-[3px]")}>
        {MOOD_SWATCHES.map((_, i) => {
          const swatch = MOOD_SWATCHES[(i + shift) % MOOD_SWATCHES.length]!;
          const pic = own[i];
          return (
            <i key={i} className={cn("art relative overflow-hidden rounded-md", `art-${swatch}`)}>
              {pic && <Photo name={pic} />}
            </i>
          );
        })}
      </div>
    );
  }
  if (own[0]) {
    return (
      <div className={cn(box, "art-paper")}>
        <Photo name={own[0]} alt={fileName ?? ""} />
      </div>
    );
  }
  if (type === "techpack") {
    return (
      <div className={cn(box, "grid content-start gap-1.5 p-2.5")} style={{ background: "#F8F6F0" }}>
        <i className="h-1.5 w-[55%] rounded-sm" style={{ background: ink }} />
        <i className="h-1.5 rounded-sm" style={{ background: "#D9D5C8" }} />
        <i className="h-1.5 w-[80%] rounded-sm" style={{ background: "#D9D5C8" }} />
        <div className="grid grid-cols-4 gap-[3px]">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="h-2 rounded-sm" style={{ background: "#E8E4D8" }} />
          ))}
        </div>
        <i className="h-1.5 w-[65%] rounded-sm" style={{ background: "#D9D5C8" }} />
      </div>
    );
  }
  if (type === "lookbook") {
    return (
      <div className={cn(box, "art-look")}>
        <LookMark text="Look" />
      </div>
    );
  }
  return (
    <div className={cn(box, type === "sample" ? "art-studio" : "art-paper")}>
      <div className="absolute inset-2 [&>svg]:h-full [&>svg]:w-full">
        <StageSvg type={type} />
      </div>
    </div>
  );
}
