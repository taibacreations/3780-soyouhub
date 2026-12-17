// File: src/app/dashboard/layout.tsx
import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { AppShell, ShellFallback } from "@/components/app-shell";

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <ClientShell>{children}</ClientShell>
    </Suspense>
  );
}

async function ClientShell({ children }: { children: ReactNode }) {
  const user = await requireRole(["CLIENT"]);
  return <AppShell user={user}>{children}</AppShell>;
}