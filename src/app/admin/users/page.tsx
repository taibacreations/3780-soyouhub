// File: src/app/admin/users/page.tsx
import Link from "next/link";
import { and, desc, eq, gt, ilike, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, users, type Role } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { ROLE_LABELS, formatDate } from "@/lib/utils";
import { SubmitButton } from "@/components/confirm-button";
import { Badge, Card, CardTitle, EmptyState, PageHeader, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SearchBar } from "@/components/search-bar";
import { resendInviteAction, revokeInviteAction, setUserStatusAction } from "@/app/actions/users";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Users & invites" };

const ROLES: Role[] = ["SUPER_ADMIN", "STAFF", "CLIENT", "HOST"];

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const me = await requireRole(["SUPER_ADMIN"]);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const role = ROLES.find((r) => r === sp.role);

  const [rows, invites] = await Promise.all([
    db.query.users.findMany({
      where: and(role ? eq(users.role, role) : undefined, q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined),
      orderBy: desc(users.createdAt),
      limit: 300,
      with: { client: { columns: { id: true, companyName: true } }, avatar: { columns: { updatedAt: true } } },
    }),
    db.query.authTokens.findMany({
      where: and(eq(authTokens.type, "INVITE"), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())),
      orderBy: desc(authTokens.createdAt),
    }),
  ]);

  return (
    <>
      <PageHeader title="Users & invites" description="Every account on the platform." />

      <SearchBar
        basePath="/admin/users"
        q={q}
        placeholder="Search name or email"
        filter={{
          name: "role",
          label: "Role",
          value: role ?? "",
          options: [{ value: "", label: "All roles" }, ...ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))],
        }}
      />

      {rows.length === 0 ? (
        <EmptyState onPage title="No users found" description="Try a different name, email or role." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>User</Th>
              <Th>Role</Th>
              <Th>Brand</Th>
              <Th>Last login</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} src={avatarUrl(u.id, u.avatar?.updatedAt)} />
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{u.name}</p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </div>
                  </div>
                </Td>
                <Td>{ROLE_LABELS[u.role]}</Td>
                <Td>
                  {u.client ? (
                    <Link href={`/admin/clients/${u.client.id}`} className="hover:text-brand">
                      {u.client.companyName}
                    </Link>
                  ) : (
                    "—"
                  )}
                </Td>
                <Td className="text-xs text-muted">{formatDate(u.lastLoginAt, true)}</Td>
                <Td>
                  <div className="flex gap-1">
                    {!u.emailVerifiedAt && <Badge tone="yellow">Unverified</Badge>}
                    <StatusBadge status={u.status} />
                  </div>
                </Td>
                <Td className="text-right">
                  {u.id !== me.id && u.status !== "PENDING" && (
                    <form action={setUserStatusAction.bind(null, u.id, u.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED")}>
                      <SubmitButton
                        variant={u.status === "SUSPENDED" ? "secondary" : "ghost"}
                        confirmText={u.status === "SUSPENDED" ? undefined : `Suspend ${u.name}? They will be signed out.`}
                      >
                        {u.status === "SUSPENDED" ? "Activate" : "Suspend"}
                      </SubmitButton>
                    </form>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Card className="mt-8">
        <CardTitle>Open invites</CardTitle>
        {invites.length === 0 ? (
          <p className="text-sm text-muted">No open invites.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {invites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{inv.email}</p>
                  <p className="text-xs text-muted">
                    {inv.role ? ROLE_LABELS[inv.role] : "—"} · sent {formatDate(inv.createdAt, true)} · expires {formatDate(inv.expiresAt)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <form action={resendInviteAction.bind(null, inv.id)}>
                    <SubmitButton variant="secondary">Resend</SubmitButton>
                  </form>
                  <form action={revokeInviteAction.bind(null, inv.id)}>
                    <SubmitButton variant="ghost" confirmText={`Cancel the invite for ${inv.email}?`}>
                      Revoke
                    </SubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}