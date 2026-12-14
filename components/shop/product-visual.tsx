import type { ArtVariant, ProductType } from "@/lib/types";
import { cn } from "@/lib/format";
import { Art } from "@/components/art/art";

// Product "photograph": the fabric Art as a backdrop + a still-life object that says
// what is being sold (a paper pattern, a swatch fan, a tech pack sheet, a 3D mesh).
// Variants that already draw a figure (studio, paper, ikatDress, trio, look) are shown as is.
// Server- and client-safe.

const FIGURE: ArtVariant[] = ["studio", "paper", "ikatDress", "trio", "look"];
const C = { cream: "#F8F6F0", line: "#23252E", rose: "#B03069", indigo: "#2B3990", saffron: "#E8B63A", rule: "#D9D5C8" };
const lift = { filter: "drop-shadow(0 14px 18px rgba(10,12,20,.32)) drop-shadow(0 2px 3px rgba(10,12,20,.18))" };

function PatternSheet() {
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid meet" style={lift} aria-hidden>
      <g transform="rotate(-6 50 42)">
        <rect x="21" y="9" width="58" height="64" rx="1.2" fill={C.cream} />
        <g stroke="rgba(43,57,144,.12)" strokeWidth=".25">
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={`h${i}`} d={`M21 ${15 + i * 7}h58`} />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <path key={`v${i}`} d={`M${27 + i * 7} 9v64`} />
          ))}
        </g>
        <g fill="none" stroke={C.line} strokeWidth=".55" strokeLinejoin="round">
          <path d="M27 16h15l3 7-1.5 41H28.5z" />
          <path d="M49 22c6-5 18-5 24 0l-3.5 36h-17z" />
          <path d="M29.5 19h11l2 5-1 37h-11z" strokeDasharray="1.2 1" strokeWidth=".35" />
        </g>
        <g stroke={C.line} strokeWidth=".35" fill="none">
          <path d="M35.5 26v30M34 28l1.5-1.6 1.6 1.6M34 54l1.5 1.6 1.6-1.6" />
          <path d="M61 28v24M59.5 30l1.5-1.6 1.6 1.6M59.5 50l1.5 1.6 1.6-1.6" />
        </g>
        <path d="M43.3 40h2.4M48 40h2.6" stroke={C.rose} strokeWidth=".9" />
        <text x="27" y="70" fontFamily="var(--font-mono)" fontSize="2.6" fill={C.line} letterSpacing=".3">
          ANDOZA · 1:1 · DXF
        </text>
      </g>
    </svg>
  );
}

function SwatchFan() {
  const card = (rot: number, fill: string, n: string) => (
    <g transform={`rotate(${rot} 50 74)`}>
      <rect x="35" y="12" width="30" height="46" rx="1.4" fill={C.cream} />
      <rect x="37.5" y="14.5" width="25" height="33" rx=".6" fill={fill} />
      <text x="37.5" y="54" fontFamily="var(--font-mono)" fontSize="2.6" fill={C.line} letterSpacing=".25">
        {n}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid meet" style={lift} aria-hidden>
      {card(-16, C.indigo, "No.04 · INDIGO")}
      {card(-3, C.rose, "No.07 · ANOR")}
      {card(11, "url(#ikatP)", "No.12 · ATLAS")}
    </svg>
  );
}

function TechSheet() {
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid meet" style={lift} aria-hidden>
      <g transform="rotate(4 50 40)">
        <rect x="27" y="8" width="46" height="64" rx="1" fill={C.cream} />
        <rect x="31" y="12" width="20" height="2.2" fill={C.line} />
        <rect x="31" y="16.5" width="38" height="1.2" fill={C.rule} />
        <rect x="31" y="19" width="30" height="1.2" fill={C.rule} />
        <g fill="none" stroke={C.line} strokeWidth=".45" strokeLinejoin="round">
          <path d="M37 25l6 2.5 6-2.5 8 4-3 6-4-2v17H40V33l-4 2-3-6z" />
          <path d="M43 27.5v22" />
        </g>
        {Array.from({ length: 4 }).map((_, r) => (
          <g key={r}>
            {Array.from({ length: 4 }).map((__, c) => (
              <rect key={c} x={31 + c * 9.6} y={55 + r * 3.6} width="8.8" height="2.8" fill={r === 0 ? C.rule : "#ECE8DC"} />
            ))}
          </g>
        ))}
        <circle cx="64" cy="28" r="4.2" fill="none" stroke={C.rose} strokeWidth=".5" />
        <path d="M62.3 28l1.2 1.2 2.4-2.6" fill="none" stroke={C.rose} strokeWidth=".6" />
      </g>
    </svg>
  );
}

function Mesh() {
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <g fill="none" stroke="rgba(248,246,240,.85)" strokeWidth=".45" strokeLinejoin="round">
        <path d="M42 10c2 3 14 3 16 0l11 6-4 14 3 7 5 37H27l5-37 3-7-4-14z" strokeWidth=".8" />
        {[22, 30, 38, 46, 54, 62, 70].map((y) => (
          <path key={y} d={`M${33 - (y - 22) / 8} ${y}q17 3 34 0`} opacity=".7" />
        ))}
        {[38, 44, 50, 56, 62].map((x) => (
          <path key={x} d={`M${x} 14q${(x - 50) / 4} 30 ${(x - 50) / 2} 60`} opacity=".6" />
        ))}
      </g>
      <g fill="rgba(248,246,240,.9)">
        <circle cx="42" cy="10" r=".9" />
        <circle cx="58" cy="10" r=".9" />
        <circle cx="69" cy="16" r=".9" />
        <circle cx="31" cy="16" r=".9" />
      </g>
    </svg>
  );
}

function Hanger() {
  return (
    <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid meet" style={lift} aria-hidden>
      <path d="M50 6a3 3 0 1 1 3 3c-1.6.8-3 1.6-3 3" fill="none" stroke={C.cream} strokeWidth=".8" />
      <path d="M33 21l17-8 17 8" fill="none" stroke={C.cream} strokeWidth=".9" />
      <path d="M43 17c2 3 12 3 14 0l7 4-3 9 2 5 7 38H30l7-38 2-5-3-9z" fill={C.cream} />
      <path d="M38 38h24" stroke="rgba(0,0,0,.18)" strokeWidth="1.4" />
    </svg>
  );
}

function objectFor(type: ProductType) {
  switch (type) {
    case "andoza":
      return <PatternSheet />;
    case "print":
      return <SwatchFan />;
    case "techpack-shablon":
      return <TechSheet />;
    case "3d":
      return <Mesh />;
    case "kapsula":
      return <Hanger />;
  }
}

export function ProductVisual({
  type,
  cover,
  className,
  look,
  seed,
  src,
}: {
  type: ProductType;
  cover: ArtVariant;
  /** the product's own photo (Product.photo); "" = drawing */
  src?: string;
  className?: string;
  look?: string;
  seed?: string;
}) {
  const withObject = !FIGURE.includes(cover);
  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <Art variant={cover} look={look} seed={seed} src={src} photo={!withObject} className="absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.035]" />
      {withObject && (
        <div className="pointer-events-none absolute inset-[9%] transition-transform duration-700 ease-out group-hover:-translate-y-1 [&>svg]:h-full [&>svg]:w-full">
          {objectFor(type)}
        </div>
      )}
    </div>
  );
}
