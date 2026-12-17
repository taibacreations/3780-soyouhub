// File: src/app/admin/clients/[id]/page.tsx
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, clients, hostClients, hosts, shops, staffAssignments, users } from "@/db/schema";
import { ADMIN_ROLES, canManageClient, requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { ActionForm, Field } from "@/components/action-form";
import { SubmitButton } from "@/components/confirm-button";
import { ClientFields } from "@/components/client-fields";
import { ShopForm } from "@/components/shop-form";
import { ShopTable } from "@/components/shop-table";
import { Badge, Card, CardTitle, Checkbox, EmptyState, Input, PageHeader, StatusBadge } from "@/components/ui";
import {
  addShopAction,
  assignStaffAction,
  changeClientStatusAction,
  deleteShopAction,
  inviteClientUserAction,
  updateClientAction,
} from "@/app/actions/clients";

export const metadata = { title: "Client" };

export default async function ClientDetailPage({ params }: PageProps<"/admin/clients/[id]">) {
  const me = await requireRole(ADMIN_ROLES);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  if (!(await canManageClient(me, id))) notFound();

  const client = await db.query.clients.findFirst({ where: eq(clients.id, id) });
  if (!client) notFound();

  const [clientShops, clientUsers, invites, linkedHosts, allStaff, assigned] = await Promise.all([
    db.query.shops.findMany({ where: eq(shops.clientId, id), orderBy: desc(shops.createdAt) }),
    db.query.users.findMany({ where: eq(users.clientId, id), orderBy: asc(users.createdAt), with: { avatar: { columns: { updatedAt: true } } } }),
    db.query.authTokens.findMany({
      where: and(eq(authTokens.clientId, id), eq(authTokens.type, "INVITE"), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())),
      orderBy: desc(authTokens.createdAt),
    }),
    db
      .select({ id: hosts.id, displayName: hosts.displayName, status: hosts.status })
      .from(hostClients)
      .innerJoin(hosts, eq(hostClients.hostId, hosts.id))
      .where(eq(hostClients.clientId, id))
      .orderBy(asc(hosts.displayName)),
    me.role === "SUPER_ADMIN"
      ? db.query.users.findMany({ where: eq(users.role, "STAFF"), orderBy: asc(users.name), columns: { id: true, name: true, email: true } })
      : [],
    db.query.staffAssignments.findMany({ where: eq(staffAssignments.clientId, id), with: { staff: { columns: { name: true } } } }),
  ]);
  const assignedIds = new Set(assigned.map((a) => a.staffId));

  const statusActions = {
    PENDING: [
      { change: "approve" as const, label: "Approve", variant: "primary" as const },
      { change: "reject" as const, label: "Reject", variant: "danger" as const, confirm: `Reject ${client.companyName}? They will be emailed.` },
    ],
    ACTIVE: [{ change: "suspend" as const, label: "Suspend", variant: "danger" as const, confirm: `Suspend ${client.companyName}? Their users will be signed out.` }],
    SUSPENDED: [{ change: "reactivate" as const, label: "Reactivate", variant: "primary" as const }],
    REJECTED: [{ change: "approve" as const, label: "Approve", variant: "primary" as const }],
  }[client.status];

  return (
    <>
      <PageHeader
        back={{ href: "/admin/clients", label: "All clients" }}
        title={client.companyName}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={client.status} />
            <span>Added {formatDate(client.createdAt)}</span>
            {client.approvedAt && <span>· Approved {formatDate(client.approvedAt)}</span>}
          </span>
        }
        actions={statusActions.map((a) => (
          <form key={a.change} action={changeClientStatusAction.bind(null, client.id, a.change)}>
            <SubmitButton variant={a.variant} size="md" confirmText={"confirm" in a ? a.confirm : undefined}>
              {a.label}
            </SubmitButton>
          </form>
        ))}
      />

      <div className="grid items-start gap-6 *:min-w-0 2xl:grid-cols-3">
        <div className="space-y-6 2xl:col-span-2">
          <Card>
            <CardTitle>Shops & channels</CardTitle>
            <ShopTable shops={clientShops} deleteAction={deleteShopAction} />
            <div className="mt-5 border-t border-line pt-5">
              <ShopForm action={addShopAction.bind(null, client.id)} />
            </div>
          </Card>

          <Card>
            <CardTitle>Details</CardTitle>
            <ActionForm action={updateClientAction.bind(null, client.id)} submitLabel="Save details" sectioned>
              <ClientFields client={client} />
            </ActionForm>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardTitle>Brand users</CardTitle>
            {clientUsers.length === 0 && invites.length === 0 ? (
              <p className="text-sm text-muted">No users yet.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {clientUsers.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2">
                    <Avatar name={u.name} src={avatarUrl(u.id, u.avatar?.updatedAt)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{u.name}</p>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {!u.emailVerifiedAt && <Badge tone="yellow">Unverified</Badge>}
                      <StatusBadge status={u.status} />
                    </div>
                  </li>
                ))}
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between gap-2">
                    <p className="truncate text-muted">{inv.email}</p>
                    <Badge tone="blue">Invited</Badge>
                  </li>
                ))}
              </ul>
            )}
            {client.status === "ACTIVE" && (
              <div className="mt-5 border-t border-line pt-5">
                <ActionForm action={inviteClientUserAction.bind(null, client.id)} submitLabel="Send invite" pendingLabel="Sending…" resetOnSuccess>
                  <Field name="email" label="Invite a user for this brand">
                    <Input id="invite-email" name="email" type="email" placeholder="name@brand.com" />
                  </Field>
                </ActionForm>
              </div>
            )}
          </Card>

          <Card>
            <CardTitle action={<Link href="/admin/hosts" className="text-sm font-medium text-brand hover:underline">Manage</Link>}>
              Hosts
            </CardTitle>
            {linkedHosts.length === 0 ? (
              <EmptyState title="No hosts linked" description="Link hosts from the host's page." />
            ) : (
              <ul className="space-y-2 text-sm">
                {linkedHosts.map((h) => (
                  <li key={h.id} className="flex items-center justify-between">
                    <Link href={`/admin/hosts/${h.id}`} className="font-medium hover:text-brand">
                      {h.displayName}
                    </Link>
                    <StatusBadge status={h.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle>Assigned staff</CardTitle>
            {me.role === "SUPER_ADMIN" ? (
              allStaff.length === 0 ? (
                <p className="text-sm text-muted">
                  No staff yet.{" "}
                  <Link href="/admin/staff" className="font-medium text-brand hover:underline">
                    Invite staff
                  </Link>
                </p>
              ) : (
                <ActionForm action={assignStaffAction.bind(null, client.id)} submitLabel="Save assignment">
                  <div className="space-y-2">
                    {allStaff.map((s) => (
                      <Checkbox key={s.id} name="staffIds" value={s.id} defaultChecked={assignedIds.has(s.id)} label={`${s.name} (${s.email})`} />
                    ))}
                  </div>
                </ActionForm>
              )
            ) : (
              <ul className="space-y-1 text-sm">
                {assigned.map((a) => (
                  <li key={a.staffId}>{a.staff.name}</li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}