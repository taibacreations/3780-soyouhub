// File: src/app/(auth)/invite/[token]/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, clients } from "@/db/schema";
import { hashToken } from "@/lib/tokens";
import { ROLE_LABELS } from "@/lib/utils";
import { ActionForm, Field } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";
import { Alert, Input, PageLoading } from "@/components/ui";
import { acceptInviteAction } from "@/app/actions/auth";

export const metadata = { title: "Accept invite" };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <AuthShell variant="invite">
      <Suspense fallback={<PageLoading />}>
        <InviteContent params={params} />
      </Suspense>
    </AuthShell>
  );
}

async function InviteContent({ params }: { params: PageProps<"/invite/[token]">["params"] }) {
  const { token } = await params;
  await connection(); // checked fresh on every request (invite expiry uses the current time)

  const invite = await db.query.authTokens.findFirst({
    where: and(
      eq(authTokens.tokenHash, hashToken(token)),
      eq(authTokens.type, "INVITE"),
      isNull(authTokens.usedAt),
      gt(authTokens.expiresAt, new Date()),
    ),
  });

  if (!invite || !invite.role) {
    return (
      <div>
        <AuthHeading title="This invite has expired" />
        <Alert tone="error">The link is invalid, already used, or older than 7 days. Ask the SoYou Hub team to send you a new invite.</Alert>
        <Link href="/login" className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-graphite">
          Go to sign in
        </Link>
      </div>
    );
  }

  const client = invite.clientId
    ? await db.query.clients.findFirst({ where: eq(clients.id, invite.clientId), columns: { companyName: true } })
    : null;

  return (
    <div>
      <AuthHeading title="Set up your account">Choose your name and a password to finish joining.</AuthHeading>

      <div className="mb-7 flex items-center gap-3 rounded-2xl bg-canvas p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush text-base font-bold text-brand">
          {(client?.companyName ?? ROLE_LABELS[invite.role]).slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{client?.companyName ?? "SoYou Hub"}</p>
          <p className="truncate text-sm text-muted">
            Joining as {ROLE_LABELS[invite.role]} · {invite.email}
          </p>
        </div>
      </div>

      <ActionForm action={acceptInviteAction} submitLabel="Create account" pendingLabel="Creating…" submitClassName="h-[52px] w-full text-[15px]">
        <input type="hidden" name="token" value={token} />
        <Field name="name" label="Full name">
          <Input id="name" name="name" autoComplete="name" required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="password" label="Password" hint="8+ characters, a letter and a number.">
            <PasswordInput id="password" name="password" autoComplete="new-password" required />
          </Field>
          <Field name="confirmPassword" label="Confirm password">
            <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
          </Field>
        </div>
      </ActionForm>
    </div>
  );
}