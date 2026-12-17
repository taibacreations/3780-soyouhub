// File: src/app/host/layout.tsx
import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { AppShell, ShellFallback } from "@/components/app-shell";

export default function HostLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <HostShell>{children}</HostShell>
    </Suspense>
  );
}

async function HostShell({ children }: { children: ReactNode }) {
  const user = await requireRole(["HOST"]);
  return <AppShell user={user}>{children}</AppShell>;
}