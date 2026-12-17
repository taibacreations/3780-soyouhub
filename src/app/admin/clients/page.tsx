// File: src/app/admin/clients/page.tsx
import Link from "next/link";
import { and, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { clients, shops, users } from "@/db/schema";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { manageableClientIds } from "@/lib/access";
import { formatDate } from "@/lib/utils";
import { EmptyState, LinkButton, PageHeader, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SearchBar } from "@/components/search-bar";

export const metadata = { title: "Clients" };

const STATUSES = ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"] as const;

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  const me = await requireRole(ADMIN_ROLES);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = STATUSES.find((s) => s === sp.status);

  const ids = await manageableClientIds(me);
  const rows =
    ids !== null && ids.length === 0
      ? []
      : await db
          .select({
            id: clients.id,
            companyName: clients.companyName,
            contactName: clients.contactName,
            email: clients.email,
            status: clients.status,
            createdAt: clients.createdAt,
          })
          .from(clients)
          .where(
            and(
              ids ? inArray(clients.id, ids) : undefined,
              status ? eq(clients.status, status) : undefined,
              q ? or(ilike(clients.companyName, `%${q}%`), ilike(clients.email, `%${q}%`), ilike(clients.contactName, `%${q}%`)) : undefined,
            ),
          )
          .orderBy(desc(clients.createdAt))
          .limit(200);

  const clientIds = rows.map((r) => r.id);
  const [shopCounts, userCounts] = clientIds.length
    ? await Promise.all([
        db.select({ clientId: shops.clientId, n: count() }).from(shops).where(inArray(shops.clientId, clientIds)).groupBy(shops.clientId),
        db.select({ clientId: users.clientId, n: count() }).from(users).where(inArray(users.clientId, clientIds)).groupBy(users.clientId),
      ])
    : [[], []];
  const shopsBy = new Map(shopCounts.map((r) => [r.clientId, r.n]));
  const usersBy = new Map(userCounts.map((r) => [r.clientId, r.n]));

  return (
    <>
      <PageHeader
        title={me.role === "STAFF" ? "My clients" : "Clients"}
        description="Brands working with SoYou Hub."
        actions={<LinkButton href="/admin/clients/new">Add client</LinkButton>}
      />

      <SearchBar
        basePath="/admin/clients"
        q={q}
        placeholder="Search brand, contact or email"
        filter={{
          name: "status",
          label: "Status",
          value: status ?? "",
          options: [{ value: "", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() }))],
        }}
      />

      {rows.length === 0 ? (
        <EmptyState
          onPage
          title={q || status ? "No clients match your filters" : "No clients yet"}
          description={me.role === "STAFF" && !q && !status ? "Ask a super admin to assign clients to you." : undefined}
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Brand</Th>
              <Th>Contact</Th>
              <Th>Status</Th>
              <Th>Shops</Th>
              <Th>Users</Th>
              <Th>Added</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-canvas">
                <Td>
                  <Link href={`/admin/clients/${c.id}`} className="font-medium text-ink hover:text-brand">
                    {c.companyName}
                  </Link>
                </Td>
                <Td>
                  <p>{c.contactName ?? "—"}</p>
                  <p className="text-xs text-muted">{c.email}</p>
                </Td>
                <Td>
                  <StatusBadge status={c.status} />
                </Td>
                <Td>{shopsBy.get(c.id) ?? 0}</Td>
                <Td>{usersBy.get(c.id) ?? 0}</Td>
                <Td className="text-xs text-muted">{formatDate(c.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}