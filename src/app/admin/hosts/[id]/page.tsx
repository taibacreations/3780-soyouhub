// File: src/app/admin/hosts/[id]/page.tsx
import { notFound } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, hostClients, hosts, users } from "@/db/schema";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { manageableClientOptions } from "@/lib/access";
import { formatDate } from "@/lib/utils";
import { ActionForm } from "@/components/action-form";
import { HostFields } from "@/components/host-fields";
import { Alert, Card, CardTitle, PageHeader, StatusBadge } from "@/components/ui";
import { inviteHostLoginAction, updateHostAction } from "@/app/actions/hosts";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Host" };

export default async function HostDetailPage({ params }: PageProps<"/admin/hosts/[id]">) {
  const me = await requireRole(ADMIN_ROLES);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const host = await db.query.hosts.findFirst({ where: eq(hosts.id, id) });
  if (!host) notFound();

  const [clientOptions, links, login, openInvite] = await Promise.all([
    manageableClientOptions(me),
    db.select({ clientId: hostClients.clientId }).from(hostClients).where(eq(hostClients.hostId, id)),
    host.userId
      ? db.query.users.findFirst({
          where: eq(users.id, host.userId),
          columns: { id: true, name: true, email: true, lastLoginAt: true, status: true },
          with: { avatar: { columns: { updatedAt: true } } },
        })
      : null,
    db.query.authTokens.findFirst({
      where: and(eq(authTokens.hostId, id), eq(authTokens.type, "INVITE"), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())),
    }),
  ]);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/hosts", label: "All hosts" }}
        title={host.displayName}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={host.status} /> Added {formatDate(host.createdAt)}
          </span>
        }
      />

      <div className="grid items-start gap-6 *:min-w-0 2xl:grid-cols-3">
        <Card className="2xl:col-span-2">
          <CardTitle>Host details</CardTitle>
          <ActionForm action={updateHostAction.bind(null, host.id)} submitLabel="Save host" sectioned>
            <HostFields host={host} clientOptions={clientOptions} linkedClientIds={links.map((l) => l.clientId)} />
          </ActionForm>
        </Card>

        <Card>
          <CardTitle>Portal login</CardTitle>
          {login ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-3">
                <Avatar name={login.name} src={avatarUrl(login.id, login.avatar?.updatedAt)} size="lg" />
                <p className="min-w-0">
                  Signs in as <b className="break-all">{login.email}</b>
                </p>
              </div>
              <p className="text-muted">Last login: {formatDate(login.lastLoginAt, true)}</p>
              <StatusBadge status={login.status} />
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <p className="text-muted">This host can&apos;t sign in yet. Send an invite to their email to give them a host dashboard.</p>
              {openInvite && <Alert tone="info">Invite sent to {openInvite.email} — waiting for them to accept.</Alert>}
              <ActionForm
                action={inviteHostLoginAction.bind(null, host.id)}
                submitLabel={openInvite ? "Resend invite" : "Send login invite"}
                pendingLabel="Sending…"
              >
                {null}
              </ActionForm>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}