// File: src/app/pending/page.tsx
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor, isFullyActive } from "@/lib/auth";
import { logoutAction, resendVerificationAction } from "@/app/actions/auth";
import { Alert, PageLoading } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { AuthHeading, AuthShell } from "@/components/auth-shell";
import { SubmitButton } from "@/components/confirm-button";

export const metadata = { title: "Account status" };

export default function PendingPage({ searchParams }: PageProps<"/pending">) {
  return (
    <AuthShell variant="pending">
      <Suspense fallback={<PageLoading />}>
        <PendingContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function PendingContent({ searchParams }: { searchParams: PageProps<"/pending">["searchParams"] }) {
  const [user, sp] = await Promise.all([getCurrentUser(), searchParams]);

  if (!user) redirect("/login");
  if (isFullyActive(user)) redirect(homePathFor(user.role));

  const suspended = user.status === "SUSPENDED" || user.clientStatus === "SUSPENDED" || user.clientStatus === "REJECTED";
  const approved = user.clientStatus === "ACTIVE" && user.status === "ACTIVE";

  return (
    <div>
      <AuthHeading title={`Hi ${user.name.split(" ")[0]}`}>
        {suspended
          ? "Your account isn't active right now. Please contact the SoYou Hub team for help."
          : `${user.clientName ?? "Your account"} is almost ready. Finish the steps below.`}
      </AuthHeading>

      <div className="space-y-3">
        {sp.verify === "ok" && <Alert tone="success">Thanks, your email is verified.</Alert>}
        {sp.verify === "invalid" && <Alert tone="error">That verification link is invalid or expired. Send yourself a new one below.</Alert>}
      </div>

      {!suspended && (
        <ol className="mt-4 space-y-3">
          <Step done={user.emailVerified} title="Verify your email" text={user.emailVerified ? "Done." : `We sent a link to ${user.email}.`}>
            {!user.emailVerified && (
              <ActionForm action={resendVerificationAction} submitLabel="Resend email" pendingLabel="Sending…" submitVariant="dark" submitClassName="h-9 px-4 text-xs" className="mt-3 space-y-3">
                {null}
              </ActionForm>
            )}
          </Step>
          {user.role === "CLIENT" && (
            <Step
              done={approved}
              title="Approval by the SoYou Hub team"
              text={approved ? "Done." : "We review every new brand. You'll get an email as soon as you're approved."}
            />
          )}
        </ol>
      )}

      <form action={logoutAction} className="mt-8">
        <SubmitButton variant="ghost" size="md" className="-ml-3">
          Sign out
        </SubmitButton>
      </form>
    </div>
  );
}

function Step({ done, title, text, children }: { done: boolean; title: string; text: string; children?: ReactNode }) {
  return (
    <li className="flex items-start gap-4 rounded-2xl bg-canvas p-5">
      <span
        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          done ? "bg-emerald-500 text-white" : "border-[3px] border-brand bg-white"
        }`}
      >
        {done ? "✓" : ""}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{text}</p>
        {children}
      </div>
    </li>
  );
}