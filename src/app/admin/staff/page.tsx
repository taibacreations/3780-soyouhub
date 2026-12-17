// File: src/app/admin/staff/page.tsx
import { asc, count, inArray } from "drizzle-orm";
import { db } from "@/db";
import { staffAssignments, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { ROLE_LABELS, formatDate } from "@/lib/utils";
import { ActionForm, Field } from "@/components/action-form";
import { SubmitButton } from "@/components/confirm-button";
import { Card, CardTitle, Input, PageHeader, Select, StatusBadge, Table, Td, Th } from "@/components/ui";
import { inviteTeamMemberAction, setTeamRoleAction, setUserStatusAction } from "@/app/actions/users";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const me = await requireRole(["SUPER_ADMIN"]);

  const team = await db.query.users.findMany({
    where: inArray(users.role, ["SUPER_ADMIN", "STAFF"]),
    orderBy: [asc(users.role), asc(users.name)],
    with: { avatar: { columns: { updatedAt: true } } },
  });
  const counts = await db.select({ staffId: staffAssignments.staffId, n: count() }).from(staffAssignments).groupBy(staffAssignments.staffId);
  const clientsBy = new Map(counts.map((c) => [c.staffId, c.n]));

  return (
    <>
      <PageHeader title="Staff" description="Super admins see everything. Staff only see the clients assigned to them (assign on each client's page)." />

      <div className="grid items-start gap-6 *:min-w-0 2xl:grid-cols-3">
        <div className="2xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Role</Th>
                <Th>Clients</Th>
                <Th>Last login</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {team.map((u) => {
                const self = u.id === me.id;
                return (
                  <tr key={u.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} src={avatarUrl(u.id, u.avatar?.updatedAt)} />
                        <div className="min-w-0">
                          <p className="font-medium text-ink">
                            {u.name} {self && <span className="text-xs text-muted">(you)</span>}
                          </p>
                          <p className="text-xs text-muted">{u.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>{ROLE_LABELS[u.role]}</Td>
                    <Td>{u.role === "STAFF" ? clientsBy.get(u.id) ?? 0 : "All"}</Td>
                    <Td className="text-xs text-muted">{formatDate(u.lastLoginAt, true)}</Td>
                    <Td>
                      <StatusBadge status={u.status} />
                    </Td>
                    <Td className="text-right">
                      {!self && (
                        <div className="flex justify-end gap-1">
                          <form action={setTeamRoleAction.bind(null, u.id, u.role === "STAFF" ? "SUPER_ADMIN" : "STAFF")}>
                            <SubmitButton
                              variant="ghost"
                              confirmText={u.role === "STAFF" ? `Make ${u.name} a Super Admin? They will see all clients.` : `Change ${u.name} to Staff?`}
                            >
                              {u.role === "STAFF" ? "Make admin" : "Make staff"}
                            </SubmitButton>
                          </form>
                          <form action={setUserStatusAction.bind(null, u.id, u.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED")}>
                            <SubmitButton
                              variant={u.status === "SUSPENDED" ? "secondary" : "ghost"}
                              confirmText={u.status === "SUSPENDED" ? undefined : `Suspend ${u.name}? They will be signed out.`}
                            >
                              {u.status === "SUSPENDED" ? "Activate" : "Suspend"}
                            </SubmitButton>
                          </form>
                        </div>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>

        <Card>
          <CardTitle>Invite a team member</CardTitle>
          <ActionForm action={inviteTeamMemberAction} submitLabel="Send invite" pendingLabel="Sending…" resetOnSuccess>
            <Field name="email" label="Email">
              <Input id="team-email" name="email" type="email" placeholder="name@soyouhub.com" />
            </Field>
            <Field name="role" label="Role">
              <Select
                id="team-role"
                name="role"
                defaultValue="STAFF"
                options={[
                  { value: "STAFF", label: "Staff", hint: "Sees assigned clients only" },
                  { value: "SUPER_ADMIN", label: "Super Admin", hint: "Full access" },
                ]}
              />
            </Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}