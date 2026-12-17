// File: src/app/admin/hosts/page.tsx
import Link from "next/link";
import { asc, count, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { hostClients, hosts } from "@/db/schema";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { Badge, EmptyState, LinkButton, PageHeader, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SearchBar } from "@/components/search-bar";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Hosts" };

export default async function HostsPage({ searchParams }: PageProps<"/admin/hosts">) {
  await requireRole(ADMIN_ROLES);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const rows = await db.query.hosts.findMany({
    where: q ? or(ilike(hosts.displayName, `%${q}%`), ilike(hosts.email, `%${q}%`), ilike(hosts.tiktokHandle, `%${q}%`)) : undefined,
    orderBy: asc(hosts.displayName),
    limit: 300,
    with: { user: { columns: { id: true }, with: { avatar: { columns: { updatedAt: true } } } } },
  });

  const counts = rows.length
    ? await db
        .select({ hostId: hostClients.hostId, n: count() })
        .from(hostClients)
        .where(inArray(hostClients.hostId, rows.map((r) => r.id)))
        .groupBy(hostClients.hostId)
    : [];
  const brandsBy = new Map(counts.map((c) => [c.hostId, c.n]));

  return (
    <>
      <PageHeader title="Hosts & creators" description="Live hosts who run sessions for brands." actions={<LinkButton href="/admin/hosts/new">Add host</LinkButton>} />

      <SearchBar basePath="/admin/hosts" q={q} placeholder="Search name, email or TikTok handle" />

      {rows.length === 0 ? (
        <EmptyState onPage title={q ? "No hosts match your search" : "No hosts yet"} description={q ? "Try a different name, email or handle." : "Add the hosts who run live sessions for your brands."} action={!q && <LinkButton href="/admin/hosts/new">Add host</LinkButton>} />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Host</Th>
              <Th>Handles</Th>
              <Th>Brands</Th>
              <Th>Login</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((h) => (
              <tr key={h.id} className="hover:bg-canvas">
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={h.displayName} src={h.user ? avatarUrl(h.user.id, h.user.avatar?.updatedAt) : null} />
                    <div className="min-w-0">
                      <Link href={`/admin/hosts/${h.id}`} className="font-medium text-ink hover:text-brand">
                        {h.displayName}
                      </Link>
                      <p className="text-xs text-muted">{h.email ?? "No email"}</p>
                    </div>
                  </div>
                </Td>
                <Td className="text-xs">
                  {h.tiktokHandle && <p>TikTok: {h.tiktokHandle}</p>}
                  {h.youtubeHandle && <p>YouTube: {h.youtubeHandle}</p>}
                  {!h.tiktokHandle && !h.youtubeHandle && "—"}
                </Td>
                <Td>{brandsBy.get(h.id) ?? 0}</Td>
                <Td>{h.userId ? <Badge tone="green">Has login</Badge> : <Badge>No login</Badge>}</Td>
                <Td>
                  <StatusBadge status={h.status} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}