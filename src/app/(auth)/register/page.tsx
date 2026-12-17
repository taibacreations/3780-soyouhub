// File: src/app/(auth)/register/page.tsx
import Link from "next/link";
import { ActionForm, Field } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { Input } from "@/components/ui";
import { registerAction } from "@/app/actions/auth";

export const metadata = { title: "Create brand account" };

export default function RegisterPage() {
  return (
    <AuthShell variant="register">
      <div>
        <AuthHeading title="Create your account">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-ink underline-offset-4 hover:text-brand hover:underline">
            Sign in
          </Link>
        </AuthHeading>

        <ActionForm action={registerAction} submitLabel="Create account" pendingLabel="Creating account…" submitClassName="h-[52px] w-full text-[15px]">
          <Field name="companyName" label="Brand / company name">
            <Input id="companyName" name="companyName" placeholder="e.g. Glow Cosmetics" required />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="name" label="Your full name">
              <Input id="name" name="name" autoComplete="name" required />
            </Field>
            <Field name="email" label="Work email">
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@brand.com" required />
            </Field>
            <Field name="phone" label="Phone (optional)">
              <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+971" />
            </Field>
            <Field name="country" label="Country (optional)">
              <Input id="country" name="country" autoComplete="country-name" placeholder="e.g. UAE" />
            </Field>
          </div>
          <Field name="website" label="Website (optional)">
            <Input id="website" name="website" type="url" placeholder="https://" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="password" label="Password" hint="8+ characters, a letter and a number.">
              <PasswordInput id="password" name="password" autoComplete="new-password" required />
            </Field>
            <Field name="confirmPassword" label="Confirm password">
              <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
            </Field>
          </div>
          <p className="text-[13px] leading-relaxed text-muted">
            After you register, our team reviews your brand. We&apos;ll email you when your dashboard is ready.
          </p>
        </ActionForm>
      </div>
    </AuthShell>
  );
}