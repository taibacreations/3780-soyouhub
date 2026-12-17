// File: src/app/admin/activity/page.tsx
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { describeActivity, formatDate } from "@/lib/utils";
import { EmptyState, PageHeader, Table, Td, Th } from "@/components/ui";
import { Avatar } from "@/components/avatar";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Activity log" };

export default async function ActivityPage() {
  await requireRole(["SUPER_ADMIN"]);
  const rows = await db.query.activityLogs.findMany({
    orderBy: desc(activityLogs.createdAt),
    limit: 300,
    with: { actor: { columns: { id: true, name: true, email: true }, with: { avatar: { columns: { updatedAt: true } } } } },
  });

  return (
    <>
      <PageHeader title="Activity log" description="The latest 300 actions on the platform." />
      {rows.length === 0 ? (
        <EmptyState onPage title="No activity yet" />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>When</Th>
              <Th>Who</Th>
              <Th>What happened</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap text-xs text-muted">{formatDate(a.createdAt, true)}</Td>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar name={a.actor?.name ?? "System"} src={a.actor ? avatarUrl(a.actor.id, a.actor.avatar?.updatedAt) : null} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{a.actor?.name ?? "System"}</p>
                      {a.actor && <p className="text-xs text-muted">{a.actor.email}</p>}
                    </div>
                  </div>
                </Td>
                <Td>{describeActivity(a.action, a.details)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}