// File: src/app/(auth)/login/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm, Field } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { Alert, Input } from "@/components/ui";
import { loginAction } from "@/app/actions/auth";

export const metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell variant="login">
      <div>
        <AuthHeading title="Welcome back">Sign in to your SoYou Hub portal.</AuthHeading>

        <Suspense>
          <ResetNotice searchParams={searchParams} />
        </Suspense>

        <ActionForm action={loginAction} submitLabel="Sign in" pendingLabel="Signing in…" submitClassName="h-[52px] w-full text-[15px]">
          <Field name="email" label="Email">
            <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@company.com" required />
          </Field>
          <Field name="password" label="Password">
            <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Your password" required />
          </Field>
          <div className="-mt-1 flex justify-end">
            <Link href="/forgot-password" className="text-sm font-semibold text-ink underline-offset-4 hover:text-brand hover:underline">
              Forgot password?
            </Link>
          </div>
        </ActionForm>

        <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-canvas px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-ink">New brand?</p>
            <p className="text-sm text-muted">Create an account to work with us.</p>
          </div>
          <Link
            href="/register"
            className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-graphite"
          >
            Register
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

async function ResetNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  if (sp.reset !== "1") return null;
  return (
    <div className="mb-6">
      <Alert tone="success">Your password was changed. Sign in with your new password.</Alert>
    </div>
  );
}