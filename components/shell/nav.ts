import type { Role } from "@/lib/types";

export type NavItem = { href: string; label: string; icon: IconName; match?: string };
export type IconName = "home" | "spark" | "brief" | "contract" | "users" | "shop" | "career" | "plus" | "portfolio" | "works";

export function sidebarFor(role: Role, slug: string): { title: string; items: NavItem[] }[] {
  if (role === "designer") {
    return [
      {
        title: "Ish joyi",
        items: [
          { href: "/dashboard", label: "Umumiy ko‘rinish", icon: "home" },
          { href: `/designers/view?slug=${slug}`, label: "Mening portfolim", icon: "portfolio", match: "/designers/view" },
          { href: "/briefs", label: "Sizga mos brieflar", icon: "brief", match: "/briefs" },
          { href: "/contracts", label: "Shartnomalar", icon: "contract" },
        ],
      },
      {
        title: "Imkoniyatlar",
        items: [
          { href: "/ai", label: "AI studiya", icon: "spark" },
          { href: "/works", label: "Ishlar", icon: "works" },
          { href: "/shop", label: "Do‘kon", icon: "shop" },
          { href: "/jobs", label: "Karyera va tanlovlar", icon: "career" },
          { href: "/designers", label: "Hamkasblar", icon: "users", match: "/designers$" },
        ],
      },
    ];
  }
  return [
    {
      title: "Ish joyi",
      items: [
        { href: "/dashboard", label: "Umumiy ko‘rinish", icon: "home" },
        { href: "/briefs/new", label: "Yangi brief (AI)", icon: "spark", match: "/briefs/new" },
        { href: "/ai", label: "AI studiya", icon: "spark" },
        { href: "/briefs", label: "Mening brieflarim", icon: "brief", match: "/briefs$|/briefs/view" },
        { href: "/contracts", label: "Shartnomalar", icon: "contract" },
      ],
    },
    {
      title: "Iste’dodlar",
      items: [
        { href: "/works", label: "Ishlar", icon: "works" },
        { href: "/designers", label: "Dizaynerlar", icon: "users" },
        { href: "/shop", label: "Do‘kon", icon: "shop" },
        { href: "/jobs", label: "Vakansiyalar", icon: "career" },
      ],
    },
  ];
}

export const TOP_NAV: NavItem[] = [
  { href: "/designers", label: "Dizaynerlar", icon: "users" },
  { href: "/works", label: "Ishlar", icon: "works" },
  { href: "/briefs", label: "Brieflar", icon: "brief" },
  { href: "/shop", label: "Do‘kon", icon: "shop" },
  { href: "/jobs", label: "Karyera", icon: "career" },
];

export const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Bosh", icon: "home" },
  { href: "/briefs", label: "Brieflar", icon: "brief" },
  { href: "/designers", label: "Dizaynerlar", icon: "users" },
  { href: "/shop", label: "Do‘kon", icon: "shop" },
  { href: "/jobs", label: "Karyera", icon: "career" },
];
