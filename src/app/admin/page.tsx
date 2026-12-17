// File: src/app/admin/page.tsx
import Link from "next/link";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs, clients, hosts, shops, users } from "@/db/schema";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { manageableClientIds } from "@/lib/access";
import { describeActivity, formatDate } from "@/lib/utils";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, StatStrip } from "@/components/ui";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Overview" };

export default async function AdminDashboardPage() {
  const me = await requireRole(ADMIN_ROLES);
  const ids = await manageableClientIds(me); // null = all
  const noClients = ids !== null && ids.length === 0;
  const clientFilter = ids ? inArray(clients.id, ids) : undefined;
  const shopFilter = ids ? inArray(shops.clientId, ids) : undefined;

  const [[clientCount], [pendingCount], [shopCount], [hostCount], [staffCount], pending, recent] = await Promise.all([
    noClients ? [{ n: 0 }] : db.select({ n: count() }).from(clients).where(clientFilter),
    noClients ? [{ n: 0 }] : db.select({ n: count() }).from(clients).where(and(eq(clients.status, "PENDING"), clientFilter)),
    noClients ? [{ n: 0 }] : db.select({ n: count() }).from(shops).where(shopFilter),
    db.select({ n: count() }).from(hosts).where(eq(hosts.status, "ACTIVE")),
    db.select({ n: count() }).from(users).where(eq(users.role, "STAFF")),
    noClients
      ? []
      : db.query.clients.findMany({
          where: and(eq(clients.status, "PENDING"), clientFilter),
          orderBy: desc(clients.createdAt),
          limit: 6,
        }),
    me.role === "SUPER_ADMIN"
      ? db.query.activityLogs.findMany({
          orderBy: desc(activityLogs.createdAt),
          limit: 8,
          with: { actor: { columns: { id: true, name: true }, with: { avatar: { columns: { updatedAt: true } } } } },
        })
      : [],
  ]);

  return (
    <>
      <PageHeader
        title={`Welcome, ${me.name.split(" ")[0]}`}
        description={me.role === "STAFF" ? "Here's what's happening with your clients." : "Here's what's happening across SoYou Hub."}
        actions={
          <>
            <LinkButton href="/admin/hosts/new" variant="secondary">
              Add host
            </LinkButton>
            <LinkButton href="/admin/clients/new">Add client</LinkButton>
          </>
        }
      />

      <StatStrip
        items={[
          { label: me.role === "STAFF" ? "My clients" : "Clients", value: clientCount.n },
          { label: "Waiting for approval", value: pendingCount.n, highlight: pendingCount.n > 0 },
          { label: "Shops & channels", value: shopCount.n },
          { label: "Active hosts", value: hostCount.n, hint: me.role === "SUPER_ADMIN" ? `${staffCount.n} staff ${staffCount.n === 1 ? "member" : "members"}` : undefined },
        ]}
      />

      <div className="mt-6 grid items-start gap-6 *:min-w-0 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardTitle
            action={
              <Link href="/admin/clients?status=PENDING" className="text-sm font-semibold text-brand hover:underline">
                See all
              </Link>
            }
          >
            Waiting for approval
          </CardTitle>
          {pending.length === 0 ? (
            <EmptyState title="You're all caught up" description="New brand sign-ups will appear here for approval." />
          ) : (
            <ul className="-mx-2">
              {pending.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 transition-colors hover:bg-canvas">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush text-sm font-bold text-brand">
                      {c.companyName.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{c.companyName}</span>
                      <span className="block truncate text-sm text-muted">
                        {c.contactName ? `${c.contactName}, ` : ""}
                        {c.email}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">{formatDate(c.createdAt)}</span>
                    <span className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white">Review</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {me.role === "SUPER_ADMIN" ? (
          <Card className="xl:col-span-2">
            <CardTitle
              action={
                <Link href="/admin/activity" className="text-sm font-semibold text-brand hover:underline">
                  See all
                </Link>
              }
            >
              Recent activity
            </CardTitle>
            {recent.length === 0 ? (
              <EmptyState title="No activity yet" />
            ) : (
              <ol className="space-y-4">
                {recent.map((a) => (
                  <li key={a.id} className="flex items-start gap-3">
                    <Avatar name={a.actor?.name ?? "System"} src={a.actor ? avatarUrl(a.actor.id, a.actor.avatar?.updatedAt) : null} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm text-graphite">
                        <span className="font-semibold text-ink">{a.actor?.name ?? "System"}</span> {describeActivity(a.action, a.details)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{formatDate(a.createdAt, true)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        ) : (
          <Card className="bg-ink text-white xl:col-span-2">
            <h2 className="text-lg font-bold">Your clients</h2>
            <p className="mt-2 text-sm text-white/60">Open a client to approve them, add their shops and invite their team.</p>
            <LinkButton href="/admin/clients" variant="primary" className="mt-5">
              Go to my clients
            </LinkButton>
          </Card>
        )}
      </div>
    </>
  );
}