// Line icons for the sign-up option chips (specialty, skill, style).
// 24×24, stroke = currentColor, so they follow the chip's on/off colours.

const MANNEQUIN = (
  <>
    <path d="M12 2.5v2" />
    <path d="M8 4.5h8c0 3-1 4.3-1.8 5.3.9 1 1.8 2.6 1.8 4.7H8c0-2.1.9-3.7 1.8-4.7C9 8.8 8 7.5 8 4.5z" />
    <path d="M12 14.5v6M9 21h6" />
  </>
);
const SET_SQUARE = (
  <>
    <path d="M4 20V4l16 16H4z" />
    <path d="M8 16v-4.5l4.5 4.5H8z" />
    <path d="M4 8h2M4 12h2" />
  </>
);
const SPEC_SHEET = (
  <>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4" />
  </>
);
const SWATCH = (
  <>
    <rect x="4" y="4" width="16" height="16" rx="2.5" />
    <path d="M12 7l2 2-2 2-2-2 2-2zM12 13l2 2-2 2-2-2 2-2zM7.5 12h.01M16.5 12h.01" />
  </>
);
const CUBE = (
  <>
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
    <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
  </>
);
const HANGER = (
  <>
    <path d="M10 5.5a2 2 0 1 1 2 2v2" />
    <path d="M12 9.5l-8.4 6.8a1 1 0 0 0 .6 1.7h15.6a1 1 0 0 0 .6-1.7L12 9.5z" />
  </>
);
const NEEDLE = (
  <>
    <path d="M20 4L5 19" />
    <path d="M17.6 5.2l1.2 1.2" />
    <path d="M18.2 6.2c-3.5-.8-6.4 1.3-5.2 4.3 1.1 2.8-1.4 5.7-5.7 5.2" />
  </>
);
const YARN = (
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M5.5 7.5c4 .2 8.6 2.8 10.4 7.6M4.3 12.5c3.4.3 6.6 2.2 8 5.4M8.3 4.6c3 1.4 6.8 5.4 7.9 9" />
    <path d="M16 16l4.5 4.5" />
  </>
);
const PENCIL = (
  <>
    <path d="M4 20l1-4.2L16.3 4.5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19 4 20z" />
    <path d="M14.5 6.3l3.2 3.2" />
  </>
);
const TECH_PACK = (
  <>
    <path d="M6 3h8l4 4v14H6V3z" />
    <path d="M14 3v4h4M9 12h6M9 15.5h6M9 19h3" />
  </>
);
const SCISSORS = (
  <>
    <circle cx="6" cy="6.5" r="2.5" />
    <circle cx="6" cy="17.5" r="2.5" />
    <path d="M8.2 7.8L20 16M8.2 16.2L20 8" />
  </>
);
const GRADING = (
  <>
    <path d="M4 4h16v16H4V4z" />
    <path d="M4 9h11v11M4 14h6v6" />
  </>
);
const ROLLER = (
  <>
    <rect x="4" y="4" width="13" height="5" rx="1.2" />
    <path d="M17 6.5h2.5v5H11v3" />
    <rect x="9.5" y="14.5" width="3" height="6" rx="1" />
  </>
);
const SHIRT = (
  <path d="M9 4L4 7l2 4 2-1v10h8V10l2 1 2-4-5-3c0 1.5-1.3 2.5-3 2.5S9 5.5 9 4z" />
);
const SCREEN_CURVE = (
  <>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
    <path d="M7 12.5c1.5-4 3.5-4.5 5-2s3.5 2 5-2" />
  </>
);
const COMPASS = (
  <>
    <circle cx="12" cy="4.5" r="1.5" />
    <path d="M11.4 6L6 20M12.6 6L18 20M8.4 14h7.2" />
  </>
);
const PLOTTER = (
  <>
    <path d="M6 9V3h12v6" />
    <rect x="3" y="9" width="18" height="8" rx="2" />
    <path d="M7 14h10v7H7v-7z" />
  </>
);
const RULER = (
  <>
    <path d="M3 17L17 3l4 4L7 21l-4-4z" />
    <path d="M7 13l2 2M10 10l2 2M13 7l2 2" />
  </>
);
const MARKER_LAYOUT = (
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 10h18M10 10v11M10 3v7" />
  </>
);
const SPHERE = (
  <>
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="9" ry="3.5" />
    <path d="M12 3c2.6 2.4 2.6 15.6 0 18" />
  </>
);
const ROTATE = (
  <>
    <path d="M20 12a8 8 0 1 1-2.3-5.6" />
    <path d="M20 4v4h-4" />
    <path d="M12 9l3 3-3 3-3-3 3-3z" />
  </>
);
const BEZIER = (
  <>
    <path d="M5 19C5 10.5 10.5 5 19 5" />
    <rect x="3" y="17" width="4" height="4" rx=".8" />
    <rect x="17" y="3" width="4" height="4" rx=".8" />
    <path d="M5 19h7M19 5v7" />
  </>
);
const SHAPES = (
  <>
    <circle cx="7.5" cy="7.5" r="3.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.2" />
    <path d="M7.5 13l4 7h-8l4-7z" />
    <circle cx="16.5" cy="16.5" r="3.5" />
  </>
);
const HOOP = (
  <>
    <circle cx="12" cy="13" r="7.5" />
    <circle cx="12" cy="13" r="4.5" />
    <path d="M10 3.5h4v2h-4v-2z" />
    <path d="M10.6 11.6l2.8 2.8M13.4 11.6l-2.8 2.8" />
  </>
);
const DOT_CIRCLE = (
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 12h.01" strokeWidth="3" />
  </>
);
const IKAT = (
  <>
    <path d="M12 3l5 9-5 9-5-9 5-9z" />
    <path d="M12 8l2.4 4-2.4 4-2.4-4L12 8z" />
    <path d="M3 12h2M19 12h2" />
  </>
);
const SNEAKER = (
  <>
    <path d="M3 16V8.5l4 1 2.5-2.5 3.2 4 5.8 1.8c1.5.5 2.5 1.6 2.5 3.2v0H3z" />
    <path d="M3 16v2.5h18V16M11 10.3l1.6-.9M12.9 12l1.4-.9" />
  </>
);
const TIE = (
  <>
    <path d="M10 3h4l-1 3H11l-1-3z" />
    <path d="M11 6l-1.5 11L12 21l2.5-4L13 6" />
  </>
);
const SPARKLE = (
  <>
    <path d="M12 3l2 6.5L20.5 12 14 14l-2 7-2-7-6.5-2L10 9.5 12 3z" />
  </>
);
const HEART = (<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />);
const BOLT = (<path d="M13 3L5 14h6.5L10.5 21 19 10h-6.5L13 3z" />);

const ICONS: Record<string, React.ReactNode> = {
  // specialties
  "spec:fashion": MANNEQUIN,
  "spec:konstruktor": SET_SQUARE,
  "spec:texnik": SPEC_SHEET,
  "spec:print": SWATCH,
  "spec:3d": CUBE,
  "spec:stilist": HANGER,
  "spec:kashta": NEEDLE,
  "spec:trikotaj": YARN,
  // craft skills
  "skill:eskiz": PENCIL,
  "skill:tech-pack": TECH_PACK,
  "skill:andoza-dxf": SCISSORS,
  "skill:grading": GRADING,
  "skill:print-dizayn": ROLLER,
  "skill:trikotaj": YARN,
  "skill:kashta": NEEDLE,
  "skill:stilistika": SHIRT,
  // software
  "skill:grafis": SCREEN_CURVE,
  "skill:gemini-cad": COMPASS,
  "skill:gerber": PLOTTER,
  "skill:lectra": RULER,
  "skill:assyst": MARKER_LAYOUT,
  "skill:clo-3d": CUBE,
  "skill:marvelous": SPHERE,
  "skill:browzwear": ROTATE,
  "skill:illustrator": BEZIER,
  "skill:coreldraw": SHAPES,
  "skill:wilcom": HOOP,
  // styles
  "style:minimalizm": DOT_CIRCLE,
  "style:milliy": IKAT,
  "style:streetwear": SNEAKER,
  "style:klassika": TIE,
  "style:avangard": SPARKLE,
  "style:romantik": HEART,
  "style:sport": BOLT,
};

/** `name` is "<group>:<value>", e.g. "spec:fashion", "skill:clo-3d", "style:sport". */
export function OptionIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className ?? "h-5 w-5"}
    >
      {ICONS[name] ?? DOT_CIRCLE}
    </svg>
  );
}
