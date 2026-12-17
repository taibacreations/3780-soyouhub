// File: src/components/shell-frame.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Store,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import { cn, SIDEBAR_COOKIE } from "@/lib/utils";
import { Logo } from "./logo";

const ICONS = {
  overview: LayoutDashboard,
  clients: Building2,
  hosts: Mic,
  staff: UserCog,
  users: UsersRound,
  activity: Activity,
  shops: Store,
  account: Settings,
} as const;

export type ShellNavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean };

type Props = {
  items: ShellNavItem[];
  user: { name: string; subtitle: string; initials: string; avatarUrl: string | null };
  homeHref: string;
  initialCollapsed: boolean;
  logoutAction: () => Promise<void>;
  children: ReactNode;
};

export function ShellFrame({ items, user, homeHref, initialCollapsed, logoutAction, children }: Props) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  // The mobile drawer stays open only on the page where it was opened, so it closes after navigating
  const [drawerOpenOn, setDrawerOpenOn] = useState<string | null>(null);
  const mobileOpen = drawerOpenOn === pathname;
  const setMobileOpen = (open: boolean) => setDrawerOpenOn(open ? pathname : null);

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  }

  const current = items.find((i) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/")));

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      <div
        aria-hidden
        onClick={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 p-3 transition-[transform,width] duration-300 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "w-[280px] lg:w-[92px]" : "w-[280px]",
        )}
      >
        <div className="flex h-full flex-col rounded-[28px] bg-ink px-3 py-5 text-white">
          {/* Brand */}
          <div className={cn("flex items-center justify-between px-2", collapsed && "lg:justify-center")}>
            <Link href={homeHref} className="flex items-center" title="SoYou Hub">
              <Logo className={cn("text-[1.2rem]", collapsed && "lg:hidden")} />
              <span aria-hidden className={cn("hidden size-8 items-center justify-center rounded-full border-[3px] border-brand", collapsed && "lg:flex")}>
                <span className="size-2 rounded-full bg-brand" />
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Nav */}
          <nav className="mt-8 flex-1 space-y-1 overflow-y-auto">
            {items.map((item) => {
              const Icon = ICONS[item.icon];
              const active = current?.href === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-full px-4 py-3 text-[15px] font-semibold transition-colors",
                    collapsed && "lg:justify-center lg:px-0",
                    active ? "bg-white text-ink" : "text-white/60 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className={cn("size-5 shrink-0", active ? "text-brand" : "")} strokeWidth={2.2} />
                  <span className={cn("truncate", collapsed && "lg:hidden")}>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User */}
          <div className="mt-4 space-y-1 border-t border-white/10 pt-4">
            <Link
              href="/account"
              title={collapsed ? "My account" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-full p-1.5 pr-3 transition-colors hover:bg-white/10",
                pathname === "/account" && "bg-white/10",
                collapsed && "lg:justify-center lg:pr-1.5",
              )}
            >
              <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-xs font-bold">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small avatar from our own route
                  <img src={user.avatarUrl} alt="" className="size-full object-cover" />
                ) : (
                  user.initials
                )}
              </span>
              <span className={cn("min-w-0 leading-tight", collapsed && "lg:hidden")}>
                <span className="block truncate text-sm font-semibold">{user.name}</span>
                <span className="block truncate text-xs text-white/50">{user.subtitle}</span>
              </span>
            </Link>
            <form action={logoutAction}>
              <button
                title={collapsed ? "Sign out" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white",
                  collapsed && "lg:justify-center lg:px-0",
                )}
              >
                <LogOut className="size-[18px] shrink-0" />
                <span className={cn(collapsed && "lg:hidden")}>Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex size-10 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-ink lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            className="hidden size-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          </button>
          <p className="truncate text-sm font-semibold text-muted">{current?.label ?? "My account"}</p>
          <Link href={homeHref} className="ml-auto lg:hidden">
            <span className="inline-flex rounded-full bg-ink px-3.5 py-2">
              <Logo className="text-sm" />
            </span>
          </Link>
        </header>

        <main className="px-4 pt-4 pb-16 sm:px-6 lg:px-8">
          <div className="w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}