// File: src/app/admin/clients/new/page.tsx
import Link from "next/link";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { ActionForm } from "@/components/action-form";
import { Card, Checkbox, FormSection, PageHeader } from "@/components/ui";
import { ClientFields } from "@/components/client-fields";
import { createClientAction } from "@/app/actions/clients";

export const metadata = { title: "Add client" };

export default async function NewClientPage() {
  await requireRole(ADMIN_ROLES);
  return (
    <>
      <PageHeader
        back={{ href: "/admin/clients", label: "All clients" }}
        title="Add client"
        description="Clients added by the team are approved straight away."
      />
      <Card className="p-6 sm:p-8">
        <ActionForm
          action={createClientAction}
          submitLabel="Create client"
          pendingLabel="Creating…"
          sectioned
          footer={
            <Link href="/admin/clients" className="text-sm font-semibold text-muted hover:text-ink">
              Cancel
            </Link>
          }
        >
          <ClientFields />
          <FormSection title="Login access" description="The contact gets an email to set a password and open the brand dashboard.">
            <Checkbox name="sendInvite" defaultChecked label="Email an invite to the main contact" />
          </FormSection>
        </ActionForm>
      </Card>
    </>
  );
}