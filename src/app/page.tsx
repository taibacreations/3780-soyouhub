// File: src/app/page.tsx
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor, isFullyActive } from "@/lib/auth";
import { PageLoading } from "@/components/ui";

export default function HomePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RedirectToHome />
    </Suspense>
  );
}

async function RedirectToHome(): Promise<null> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isFullyActive(user)) redirect("/pending");
  redirect(homePathFor(user.role));
}