// File: src/app/(auth)/reset-password/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm, Field } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { Alert, PageLoading } from "@/components/ui";
import { resetPasswordAction } from "@/app/actions/auth";

export const metadata = { title: "Reset password" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthShell variant="reset">
      <div>
        <AuthHeading title="Choose a new password">Use at least 8 characters, with a letter and a number.</AuthHeading>
        <Suspense fallback={<PageLoading />}>
          <ResetForm searchParams={searchParams} />
        </Suspense>
      </div>
    </AuthShell>
  );
}

async function ResetForm({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";

  if (!token) {
    return (
      <div className="space-y-6">
        <Alert tone="error">This reset link is missing or broken.</Alert>
        <Link href="/forgot-password" className="inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-graphite">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <ActionForm action={resetPasswordAction} submitLabel="Update password" pendingLabel="Updating…" submitClassName="h-[52px] w-full text-[15px]">
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="New password">
        <PasswordInput id="password" name="password" autoComplete="new-password" required />
      </Field>
      <Field name="confirmPassword" label="Confirm new password">
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
      </Field>
    </ActionForm>
  );
}