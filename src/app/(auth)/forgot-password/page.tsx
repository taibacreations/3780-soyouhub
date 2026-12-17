// File: src/app/(auth)/forgot-password/page.tsx
import Link from "next/link";
import { ActionForm, Field } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { Input } from "@/components/ui";
import { forgotPasswordAction } from "@/app/actions/auth";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell variant="reset">
      <div>
        <AuthHeading title="Reset your password">Enter the email you sign in with and we&apos;ll send you a reset link.</AuthHeading>

        <ActionForm action={forgotPasswordAction} submitLabel="Send reset link" pendingLabel="Sending…" submitClassName="h-[52px] w-full text-[15px]">
          <Field name="email" label="Email">
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required />
          </Field>
        </ActionForm>

        <Link href="/login" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-brand">
          <span aria-hidden>←</span> Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}