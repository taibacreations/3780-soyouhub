// File: src/app/account/layout.tsx
import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { AppShell, ShellFallback } from "@/components/app-shell";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}

async function AccountShell({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}