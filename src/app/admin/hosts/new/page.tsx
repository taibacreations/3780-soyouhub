// File: src/app/admin/hosts/new/page.tsx
import Link from "next/link";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { manageableClientOptions } from "@/lib/access";
import { ActionForm } from "@/components/action-form";
import { HostFields } from "@/components/host-fields";
import { Card, PageHeader } from "@/components/ui";
import { createHostAction } from "@/app/actions/hosts";

export const metadata = { title: "Add host" };

export default async function NewHostPage() {
  const me = await requireRole(ADMIN_ROLES);
  const clientOptions = await manageableClientOptions(me);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/hosts", label: "All hosts" }}
        title="Add host"
        description="After saving, you can invite the host to log in."
      />
      <Card className="p-6 sm:p-8">
        <ActionForm
          action={createHostAction}
          submitLabel="Create host"
          pendingLabel="Creating…"
          sectioned
          footer={
            <Link href="/admin/hosts" className="text-sm font-semibold text-muted hover:text-ink">
              Cancel
            </Link>
          }
        >
          <HostFields clientOptions={clientOptions} />
        </ActionForm>
      </Card>
    </>
  );
}