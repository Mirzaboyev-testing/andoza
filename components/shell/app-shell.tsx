"use client";

import Link from "next/link";
import { useDB } from "@/lib/db";
import { getCompany, getDesigner } from "@/lib/queries";
import { COMPANY_KIND_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { somShort } from "@/lib/format";
import type { User } from "@/lib/types";
import { IkatDefs } from "@/components/art/art";
import { TOP_NAV, mobileNavFor, moreNavFor, sidebarFor } from "./nav";
import { MobileTabs, NotificationBell, SideNav, ThemeToggle, TopNav, UserMenu } from "./shell-client";
import { Icon } from "./icons";
import { CUSTOMER_FEE_PCT, REDUCED_FEE_PCT, STANDARD_FEE_PCT } from "@/lib/rules";

// App frame: top bar + left sidebar (desktop) + bottom tabs (mobile).
// Layout idea from the FORM prototype, visual system from ANDOZA.

const gutter = {
  paddingLeft: "max(16px, env(safe-area-inset-left, 0px))",
  paddingRight: "max(16px, env(safe-area-inset-right, 0px))",
};

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-baseline gap-1.5" aria-label="ANDOZA bosh sahifa">
      <span className="display text-[26px] font-semibold leading-none tracking-[-0.02em]">ANDOZA</span>
      <span className="h-1.5 w-1.5 rounded-full bg-rose" aria-hidden />
    </Link>
  );
}

/** Shown in the static HTML and while the session is read from the browser. */
export function ShellLoading() {
  return (
    <div className="min-h-screen" aria-busy="true">
      <header className="border-b border-rule bg-sheet/90">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center" style={gutter}>
          <span className="display text-[26px] font-semibold leading-none tracking-[-0.02em]">ANDOZA</span>
          <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-rose" aria-hidden />
        </div>
      </header>
      <div className="mx-auto grid max-w-[1440px] gap-4 pt-10" style={gutter}>
        <span className="h-3 w-40 animate-pulse rounded-full bg-rule" />
        <span className="h-10 w-80 max-w-full animate-pulse rounded-xl bg-rule/70" />
        <span className="mt-4 h-48 w-full animate-pulse rounded-3xl bg-rule/50" />
      </div>
    </div>
  );
}

export function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  const db = useDB();
  const notifications = db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const designer = user.role === "designer" ? getDesigner(user.id, db) : undefined;
  const company = user.role === "company" ? getCompany(user.id, db) : undefined;
  const subtitle = designer
    ? `${designer.profile.title} · ${LEVEL_LABEL[designer.profile.level]}`
    : company
      ? `${COMPANY_KIND_LABEL[company.profile.kind]} · balans ${somShort(company.profile.balance)}`
      : user.city;
  const profileHref = user.role === "designer" ? `/designers/view?slug=${user.slug}` : "/briefs";

  return (
    <div className="min-h-screen">
      <IkatDefs />
      <div aria-hidden className="fixed inset-x-0 top-0 z-50 bg-sheet" style={{ height: "env(safe-area-inset-top, 0px)" }} />
      <header className="sticky z-40 border-b border-rule bg-sheet/90 backdrop-blur" style={{ top: "env(safe-area-inset-top, 0px)" }}>
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4" style={gutter}>
          <div className="flex items-center gap-8">
            <Logo />
            <TopNav items={TOP_NAV} />
          </div>
          <div className="flex items-center gap-2">
            {user.role === "company" && (
              <Link
                href="/briefs/new"
                title="Yangi buyurtma"
                // 1024–1279px: the top nav takes the room, so the label hides again (no header overflow)
                className="inline-flex h-10 w-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink text-[13.5px] font-semibold text-sheet transition hover:opacity-90 md:w-auto md:px-4 lg:w-10 lg:px-0 xl:w-auto xl:px-4"
              >
                <Icon name="spark" size={16} /> <span className="sr-only md:not-sr-only lg:sr-only xl:not-sr-only">Yangi buyurtma</span>
              </Link>
            )}
            {/* phones: the theme switch lives in the user menu */}
            <ThemeToggle className="hidden sm:grid" />
            <NotificationBell items={notifications} />
            <UserMenu id={user.id} name={user.name} hue={user.hue} role={user.role} subtitle={subtitle} profileHref={profileHref} more={moreNavFor(user.role, user.slug)} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[240px_minmax(0,1fr)]" style={gutter}>
        {/* scrolls on short laptop screens (≈ under 770 px tall) instead of cutting off the fee card */}
        <aside className="sticky top-20 -mx-2 hidden h-[calc(100vh-6rem)] flex-col gap-6 overflow-y-auto px-2 py-6 [scrollbar-width:none] lg:flex">
          <SideNav groups={sidebarFor(user.role, user.slug)} />
          <div className="mt-auto flex-none overflow-hidden rounded-2xl bg-ink p-4 text-sheet">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] opacity-70">{user.role === "designer" ? "Komissiya" : "Buyurtmachi uchun"}</p>
            <p className="display mt-2 text-[19px] leading-snug">
              {user.role === "designer"
                ? `Faqat pul olganda: ${STANDARD_FEE_PCT}%; takroriy mijoz, talaba va junior uchun ${REDUCED_FEE_PCT}%`
                : `Buyurtma, arizalar va tanlash bepul. Komissiya ${CUSTOMER_FEE_PCT}%`}
            </p>
            <p className="mt-2 text-[12.5px] opacity-70">
              {user.role === "designer" ? "Profil va ariza yuborish bepul" : "Escrow’ga aynan kelishilgan summa"}
            </p>
          </div>
        </aside>
        <main className="min-w-0 pb-28 pt-7 lg:pb-16">{children}</main>
      </div>

      <MobileTabs items={mobileNavFor(user.role)} />
    </div>
  );
}
