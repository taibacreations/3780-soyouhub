// File: src/app/(auth)/layout.tsx
import type { ReactNode } from "react";

// Each sign-in page renders <AuthShell> itself, so it can pick its own panel text.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}