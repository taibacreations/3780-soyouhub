// File: src/app/host/page.tsx
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, hostClients } from "@/db/schema";
import { getHostProfileForUser, requireRole } from "@/lib/auth";
import { Alert, Card, CardTitle, EmptyState, PageHeader, StatStrip } from "@/components/ui";

export const metadata = { title: "Overview" };

export default async function HostDashboardPage() {
  const me = await requireRole(["HOST"]);
  const profile = await getHostProfileForUser(me.id);

  const brands = profile
    ? await db
        .select({ id: clients.id, companyName: clients.companyName })
        .from(hostClients)
        .innerJoin(clients, eq(hostClients.clientId, clients.id))
        .where(eq(hostClients.hostId, profile.id))
        .orderBy(asc(clients.companyName))
    : [];

  return (
    <>
      <PageHeader title={`Hi, ${me.name.split(" ")[0]}`} description="Your brands and live sessions." />

      {!profile && (
        <div className="mb-6">
          <Alert tone="warning">Your login isn&apos;t linked to a host profile yet. Please contact the SoYou Hub team.</Alert>
        </div>
      )}

      <StatStrip
        items={[
          { label: "Brands", value: brands.length },
          { label: "Upcoming sessions", value: "—", hint: "Scheduling is coming soon" },
          { label: "Sessions this month", value: "—", hint: "Scheduling is coming soon" },
          { label: "Hours live", value: "—", hint: "Scheduling is coming soon" },
        ]}
      />

      <div className="mt-6 grid items-start gap-6 *:min-w-0 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardTitle>Brands you work with</CardTitle>
          {brands.length === 0 ? (
            <EmptyState title="No brands yet" description="The team will link you to the brands you host for." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {brands.map((b) => (
                <li key={b.id} className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-blush text-sm font-bold text-brand">
                    {b.companyName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="font-semibold text-ink">{b.companyName}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="xl:col-span-2">
          <CardTitle>My profile</CardTitle>
          {profile ? (
            <dl className="divide-y divide-line text-sm">
              <Row label="Name" value={profile.displayName} />
              <Row label="TikTok" value={profile.tiktokHandle} />
              <Row label="YouTube" value={profile.youtubeHandle} />
              <Row label="Phone" value={profile.phone} />
            </dl>
          ) : (
            <p className="text-sm text-muted">—</p>
          )}
        </Card>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold text-ink">{value ?? "—"}</dd>
    </div>
  );
}