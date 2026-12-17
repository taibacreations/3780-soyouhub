// File: src/app/admin/layout.tsx
import { Suspense, type ReactNode } from "react";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { AppShell, ShellFallback } from "@/components/app-shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  const user = await requireRole(ADMIN_ROLES);
  return <AppShell user={user}>{children}</AppShell>;
}