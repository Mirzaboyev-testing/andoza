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
          { href: `/designers/view?slug=${slug}`, label: "Mening profilim", icon: "portfolio", match: "/designers/view" },
          { href: "/briefs", label: "Sizga mos buyurtmalar", icon: "brief", match: "/briefs" },
          { href: "/contracts", label: "Shartnomalar", icon: "contract" },
        ],
      },
      {
        title: "Imkoniyatlar",
        items: [
          { href: "/ai", label: "AI studiya", icon: "spark" },
          { href: "/works", label: "Ishlar", icon: "works" },
          { href: "/shop", label: "Do‘kon", icon: "shop" },
          { href: "/jobs", label: "Karyera", icon: "career" },
          { href: "/designers", label: "Dizaynerlar", icon: "users", match: "/designers$" },
          { href: "/grading", label: "Grading", icon: "career" },
        ],
      },
    ];
  }
  return [
    {
      title: "Ish joyi",
      items: [
        { href: "/dashboard", label: "Umumiy ko‘rinish", icon: "home" },
        { href: "/briefs/new", label: "Yangi buyurtma (AI)", icon: "spark", match: "/briefs/new" },
        { href: "/ai", label: "AI studiya", icon: "spark" },
        { href: "/briefs", label: "Mening buyurtmalarim", icon: "brief", match: "/briefs$|/briefs/view" },
        { href: "/contracts", label: "Shartnomalar", icon: "contract" },
        { href: "/grading", label: "Grading", icon: "career" },
      ],
    },
    {
      title: "Iste’dodlar",
      items: [
        { href: "/works", label: "Ishlar", icon: "works" },
        { href: "/designers", label: "Dizaynerlar", icon: "users" },
        { href: "/shop", label: "Do‘kon", icon: "shop" },
        { href: "/jobs", label: "Karyera", icon: "career" },
      ],
    },
  ];
}

export const TOP_NAV: NavItem[] = [
  { href: "/designers", label: "Dizaynerlar", icon: "users" },
  { href: "/works", label: "Ishlar", icon: "works" },
  { href: "/briefs", label: "Buyurtmalar", icon: "brief" },
  { href: "/shop", label: "Do‘kon", icon: "shop" },
  { href: "/jobs", label: "Karyera", icon: "career" },
];

/**
 * Phone tab bar: five tabs per role (Shartnomalar is the money flow, so both roles get it).
 * Sidebar items that don't fit are listed in the user menu on phones (see moreNavFor).
 */
export function mobileNavFor(role: Role): NavItem[] {
  const home: NavItem = { href: "/dashboard", label: "Bosh", icon: "home" };
  const briefs: NavItem = { href: "/briefs", label: "Buyurtmalar", icon: "brief" };
  const contracts: NavItem = { href: "/contracts", label: "Shartnomalar", icon: "contract" };
  const shop: NavItem = { href: "/shop", label: "Do‘kon", icon: "shop" };
  return role === "designer"
    ? [home, briefs, contracts, shop, { href: "/jobs", label: "Karyera", icon: "career" }]
    : [home, briefs, contracts, { href: "/designers", label: "Dizaynerlar", icon: "users" }, shop];
}

/** Sidebar items missing from the phone tab bar (the profile and "Yangi brief" have their own buttons). */
export function moreNavFor(role: Role, slug: string): NavItem[] {
  const tabs = mobileNavFor(role).map((t) => t.href);
  return sidebarFor(role, slug)
    .flatMap((g) => g.items)
    .filter((it) => !tabs.includes(it.href) && it.icon !== "portfolio" && it.href !== "/briefs/new");
}
