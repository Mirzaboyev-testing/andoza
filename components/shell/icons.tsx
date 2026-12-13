import type { IconName } from "./nav";

// Line icons drawn for ANDOZA (1.6px stroke, 20px grid). Use currentColor.
export function Icon({ name, size = 18, className }: { name: IconName | "bell" | "sun" | "moon" | "search" | "logout" | "reset" | "menu" | "arrow" | "code"; size?: number; className?: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, React.ReactNode> = {
    home: <path {...p} d="M3.5 9.5 10 4l6.5 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-4V17H4.5a1 1 0 0 1-1-1z" />,
    portfolio: (
      <>
        <rect {...p} x="3" y="4" width="14" height="12" rx="2" />
        <path {...p} d="M3 12.5l3.8-3.3 3 2.6 2.4-2 4.8 4" />
      </>
    ),
    spark: <path {...p} d="M10 3v4M10 13v4M3 10h4M13 10h4M5.6 5.6l2.1 2.1M12.3 12.3l2.1 2.1M14.4 5.6l-2.1 2.1M7.7 12.3l-2.1 2.1" />,
    brief: (
      <>
        <path {...p} d="M6 3.5h6l3 3V16a.5.5 0 0 1-.5.5h-8.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z" />
        <path {...p} d="M12 3.5V7h3M7.5 10.5h5M7.5 13h3.5" />
      </>
    ),
    contract: (
      <>
        <path {...p} d="M3 7h14v9H3z" />
        <path {...p} d="M3 10h14M7 4v3M13 4v3" strokeDasharray="0" />
      </>
    ),
    users: (
      <>
        <circle {...p} cx="7.5" cy="7.5" r="2.8" />
        <path {...p} d="M2.8 16c.6-2.6 2.4-4 4.7-4s4.1 1.4 4.7 4M12.5 5.2a2.6 2.6 0 0 1 0 5M14.2 12.3c1.6.5 2.6 1.8 3 3.7" />
      </>
    ),
    shop: (
      <>
        <path {...p} d="M4 7h12l-1 9.5H5z" />
        <path {...p} d="M7.3 7V5.8a2.7 2.7 0 0 1 5.4 0V7" />
      </>
    ),
    career: <path {...p} d="M3 15l4.5-4.5 3 3L17 7M12.5 7H17v4.5" />,
    plus: <path {...p} d="M10 4v12M4 10h12" />,
    works: (
      <>
        <rect {...p} x="3.5" y="3.5" width="5.5" height="7.5" rx="1.2" />
        <rect {...p} x="11" y="3.5" width="5.5" height="4.5" rx="1.2" />
        <rect {...p} x="3.5" y="13" width="5.5" height="3.5" rx="1.2" />
        <rect {...p} x="11" y="10" width="5.5" height="6.5" rx="1.2" />
      </>
    ),
    bell: <path {...p} d="M5 13.5V9a5 5 0 0 1 10 0v4.5l1.3 1.5H3.7zM8.3 17a1.8 1.8 0 0 0 3.4 0" />,
    sun: (
      <>
        <circle {...p} cx="10" cy="10" r="3.2" />
        <path {...p} d="M10 2.8v1.6M10 15.6v1.6M2.8 10h1.6M15.6 10h1.6M4.9 4.9 6 6M14 14l1.1 1.1M15.1 4.9 14 6M6 14l-1.1 1.1" />
      </>
    ),
    moon: <path {...p} d="M15.5 12.4A6 6 0 0 1 7.6 4.5a6 6 0 1 0 7.9 7.9z" />,
    search: (
      <>
        <circle {...p} cx="9" cy="9" r="5" />
        <path {...p} d="m13 13 3.5 3.5" />
      </>
    ),
    logout: <path {...p} d="M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3M12 13.5 15.5 10 12 6.5M15.5 10H8" />,
    reset: <path {...p} d="M4 10a6 6 0 1 0 1.8-4.3M4 4v3.5h3.5" />,
    menu: <path {...p} d="M4 6h12M4 10h12M4 14h12" />,
    arrow: <path {...p} d="M6 14 14 6M7.5 6H14v6.5" />,
    code: <path {...p} d="M7 6 3 10l4 4M13 6l4 4-4 4M11.2 4.5 8.8 15.5" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={className}>
      {paths[name]}
    </svg>
  );
}
