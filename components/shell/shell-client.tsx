"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Notification, Role } from "@/lib/types";
import { cn, timeAgo } from "@/lib/format";
import { logout, markNotificationsRead, resetDemo } from "@/lib/actions/auth";
import { STORAGE_NS } from "@/lib/env";
import { Avatar } from "@/components/ui/primitives";
import { Icon } from "./icons";
import type { NavItem } from "./nav";

function isActive(rawPath: string, item: NavItem) {
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  if (item.match) return new RegExp(`^(${item.match})`).test(pathname);
  if (item.href === "/dashboard") return pathname === "/dashboard";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function TopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Asosiy bo‘limlar">
      {items.map((it) => {
        const on = isActive(pathname, it);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "rounded-full px-3.5 py-2 text-[13.5px] font-medium transition",
              on ? "bg-ink text-sheet" : "text-muted hover:bg-accent-soft hover:text-ink",
            )}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SideNav({ groups }: { groups: { title: string; items: NavItem[] }[] }) {
  const pathname = usePathname();
  return (
    <div className="grid gap-6">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="label mb-2 px-3">{g.title}</p>
          <ul className="grid gap-0.5">
            {g.items.map((it) => {
              const on = isActive(pathname, it);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition",
                      on ? "bg-sheet text-ink shadow-soft ring-1 ring-rule" : "text-muted hover:bg-sheet/70 hover:text-ink",
                    )}
                  >
                    <span className={on ? "text-accent" : ""}>
                      <Icon name={it.icon} />
                    </span>
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function MobileTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobil menyu"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-sheet/95 backdrop-blur lg:hidden"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <ul className="mx-auto flex max-w-lg justify-around">
        {items.map((it) => {
          const on = isActive(pathname, it);
          return (
            <li key={it.href}>
              <Link href={it.href} className={cn("flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-medium", on ? "text-ink" : "text-muted")}>
                <span className={cn("grid h-7 w-10 place-items-center rounded-full", on && "bg-accent-soft text-accent")}>
                  <Icon name={it.icon} size={19} />
                </span>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function useOutside(ref: React.RefObject<HTMLElement | null>, onOut: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onOut();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, onOut]);
}

function subscribeTheme(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  window.addEventListener("andoza-theme", cb);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("andoza-theme", cb);
  };
}
function isDarkNow() {
  const attr = document.documentElement.dataset.theme;
  return attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Same key as the inline script in app/layout.tsx (per site, so dev and main don't share it). */
const THEME_KEY = `${STORAGE_NS}:theme`;

function useTheme(): [dark: boolean, toggle: () => void] {
  const dark = useSyncExternalStore(subscribeTheme, isDarkNow, () => false);
  const toggle = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* storage blocked */
    }
    window.dispatchEvent(new Event("andoza-theme"));
  };
  return [dark, toggle];
}

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, toggle] = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
      className={cn("grid h-10 w-10 place-items-center rounded-full border border-rule bg-sheet text-muted transition hover:text-ink", className)}
    >
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

/** Theme switch as a user-menu row (phones, where the header has no room for the round button). */
function ThemeMenuItem({ className }: { className?: string }) {
  const [dark, toggle] = useTheme();
  return (
    <button type="button" onClick={toggle} className={cn("flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13.5px] hover:bg-paper", className)}>
      <Icon name={dark ? "sun" : "moon"} size={16} /> {dark ? "Yorug‘ rejim" : "Qorong‘i rejim"}
    </button>
  );
}

export function NotificationBell({ items }: { items: Notification[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false));
  const unread = items.filter((n) => !n.read).length;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open && unread) void markNotificationsRead();
        }}
        aria-label={`Bildirishnomalar${unread ? `, ${unread} ta yangi` : ""}`}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-rule bg-sheet text-muted transition hover:text-ink"
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[10.5px] font-bold text-sheet">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="rise absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-rule bg-sheet shadow-card">
          <p className="label border-b border-rule px-4 py-3">Bildirishnomalar</p>
          {items.length === 0 && <p className="px-4 py-6 text-sm text-muted">Hozircha yangilik yo‘q.</p>}
          <ul className="max-h-80 overflow-y-auto">
            {items.slice(0, 8).map((n) => (
              <li key={n.id} className="border-b border-rule last:border-0">
                <Link href={n.href ?? "/dashboard"} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 text-[13.5px] hover:bg-paper">
                  <span className={cn("mt-1.5 h-2 w-2 flex-none rounded-full", n.read ? "bg-rule" : "bg-rose")} />
                  <span className="grid gap-0.5">
                    <span>{n.text}</span>
                    <span className="text-[11.5px] text-muted">{timeAgo(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function UserMenu({
  id,
  name,
  hue,
  role,
  subtitle,
  profileHref,
  more = [],
}: {
  /** user id: persona photo */
  id?: string;
  name: string;
  hue: number;
  role: Role;
  subtitle: string;
  profileHref: string;
  /** sections that don't fit in the phone tab bar (shown below lg only) */
  more?: NavItem[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false));
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-full border border-rule bg-sheet py-1 pl-1 pr-3 transition hover:border-ink/30"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={name} id={id} hue={hue} size={32} />
        <span className="hidden max-w-[150px] truncate text-left text-[13px] font-semibold leading-tight sm:block">
          {name}
          <span className="block text-[11px] font-normal text-muted">{role === "designer" ? "Dizayner" : "Buyurtmachi"}</span>
        </span>
      </button>
      {open && (
        <div role="menu" className="rise absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-rule bg-sheet shadow-card">
          <div className="border-b border-rule px-4 py-3">
            <p className="text-sm font-semibold">{name}</p>
            <p className="text-[12px] text-muted">{subtitle}</p>
          </div>
          <Link href={profileHref} onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] hover:bg-paper">
            <Icon name="portfolio" size={16} /> {role === "designer" ? "Mening profilim" : "Mening buyurtmalarim"}
          </Link>
          {more.map((it) => (
            <Link key={it.href} href={it.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-[13.5px] hover:bg-paper lg:hidden">
              <Icon name={it.icon} size={16} /> {it.label}
            </Link>
          ))}
          <ThemeMenuItem className="sm:hidden" />
          <Link href="/login?mode=signin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 border-t border-rule px-4 py-2.5 text-[13.5px] hover:bg-paper">
            <Icon name="users" size={16} /> Boshqa rolga o‘tish
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void resetDemo();
            }}
            className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13.5px] hover:bg-paper"
          >
            <Icon name="reset" size={16} /> Demo ma’lumotlarini tiklash
          </button>
          <form action={logout} className="border-t border-rule">
            <button className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13.5px] text-rose hover:bg-paper">
              <Icon name="logout" size={16} /> Chiqish
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
