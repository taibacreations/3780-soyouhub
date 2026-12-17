// File: src/app/dashboard/page.tsx
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { hostClients, hosts, shops, userAvatars } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { PLATFORM_LABELS } from "@/lib/utils";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, StatStrip, StatusBadge } from "@/components/ui";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Overview" };

export default async function ClientDashboardPage() {
  const me = await requireRole(["CLIENT"]);
  const clientId = me.clientId!;

  const [clientShops, clientHosts] = await Promise.all([
    db.query.shops.findMany({ where: eq(shops.clientId, clientId), orderBy: desc(shops.createdAt) }),
    db
      .select({
        id: hosts.id,
        displayName: hosts.displayName,
        tiktokHandle: hosts.tiktokHandle,
        userId: hosts.userId,
        avatarUpdatedAt: userAvatars.updatedAt,
      })
      .from(hostClients)
      .innerJoin(hosts, eq(hostClients.hostId, hosts.id))
      .leftJoin(userAvatars, eq(userAvatars.userId, hosts.userId))
      .where(eq(hostClients.clientId, clientId))
      .orderBy(asc(hosts.displayName)),
  ]);

  return (
    <>
      <PageHeader title={me.clientName ?? "Overview"} description={`Welcome back, ${me.name.split(" ")[0]}.`} />

      {/* Sales numbers fill in once TikTok Shop / YouTube are connected */}
      <StatStrip
        items={[
          { label: "Total sales", value: "—", hint: "Needs a connected shop" },
          { label: "Orders", value: "—", hint: "Needs a connected shop" },
          { label: "Live sessions", value: "—", hint: "Needs a connected shop" },
          { label: "Shops & channels", value: clientShops.length },
        ]}
      />

      <div className="mt-6 grid items-start gap-6 *:min-w-0 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardTitle
            action={
              <Link href="/dashboard/shops" className="text-sm font-semibold text-brand hover:underline">
                Manage
              </Link>
            }
          >
            Shops & channels
          </CardTitle>
          {clientShops.length === 0 ? (
            <EmptyState
              title="Add your first shop"
              description="Add your TikTok Shops and YouTube channels so we can set them up."
              action={<LinkButton href="/dashboard/shops">Add a shop</LinkButton>}
            />
          ) : (
            <ul className="divide-y divide-line">
              {clientShops.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{s.name}</p>
                    <p className="text-sm text-muted">{PLATFORM_LABELS[s.platform]}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardTitle>Your hosts</CardTitle>
          {clientHosts.length === 0 ? (
            <EmptyState title="No hosts yet" description="Our team will assign hosts for your live sessions." />
          ) : (
            <ul className="space-y-3">
              {clientHosts.map((h) => (
                <li key={h.id} className="flex items-center gap-3">
                  <Avatar name={h.displayName} src={h.userId ? avatarUrl(h.userId, h.avatarUpdatedAt) : null} className="bg-ink" />
                  <div>
                    <p className="font-semibold text-ink">{h.displayName}</p>
                    {h.tiktokHandle && <p className="text-sm text-muted">{h.tiktokHandle}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl bg-ink p-8 text-white sm:p-10">
        <p className="font-display max-w-2xl text-3xl sm:text-4xl">Your sales and live results will show here.</p>
        <p className="mt-3 max-w-xl text-white/60">
          Once your TikTok Shop and YouTube accounts are connected, you&apos;ll see sales, orders and how each live session performed.
        </p>
      </div>
    </>
  );
}