// File: src/components/app-shell.tsx
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import type { CurrentUser } from "@/lib/auth";
import { ROLE_LABELS, SIDEBAR_COOKIE } from "@/lib/utils";
import { logoutAction } from "@/app/actions/auth";
import { ShellFrame, type ShellNavItem } from "./shell-frame";

function navFor(user: CurrentUser): ShellNavItem[] {
  switch (user.role) {
    case "SUPER_ADMIN":
      return [
        { href: "/admin", label: "Overview", icon: "overview", exact: true },
        { href: "/admin/clients", label: "Clients", icon: "clients" },
        { href: "/admin/hosts", label: "Hosts", icon: "hosts" },
        { href: "/admin/staff", label: "Staff", icon: "staff" },
        { href: "/admin/users", label: "Users & invites", icon: "users" },
        { href: "/admin/activity", label: "Activity log", icon: "activity" },
      ];
    case "STAFF":
      return [
        { href: "/admin", label: "Overview", icon: "overview", exact: true },
        { href: "/admin/clients", label: "My clients", icon: "clients" },
        { href: "/admin/hosts", label: "Hosts", icon: "hosts" },
      ];
    case "CLIENT":
      return [
        { href: "/dashboard", label: "Overview", icon: "overview", exact: true },
        { href: "/dashboard/shops", label: "Shops & channels", icon: "shops" },
      ];
    case "HOST":
      return [{ href: "/host", label: "Overview", icon: "overview", exact: true }];
  }
}

function homeFor(user: CurrentUser) {
  return user.role === "CLIENT" ? "/dashboard" : user.role === "HOST" ? "/host" : "/admin";
}

export async function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "1";
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <ShellFrame
      items={navFor(user)}
      user={{ name: user.name, subtitle: user.clientName ?? ROLE_LABELS[user.role], initials, avatarUrl: user.avatarUrl }}
      homeHref={homeFor(user)}
      initialCollapsed={collapsed}
      logoutAction={logoutAction}
    >
      {children}
    </ShellFrame>
  );
}

export function ShellFallback() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden p-3 lg:block">
        <div className="h-[calc(100vh-24px)] w-[256px] rounded-[28px] bg-ink" />
      </div>
      <div className="flex flex-1 items-center justify-center">
        <div className="size-7 animate-spin rounded-full border-[3px] border-line border-t-brand" />
      </div>
    </div>
  );
}