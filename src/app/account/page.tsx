// File: src/app/account/page.tsx
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/utils";
import { ActionForm, Field } from "@/components/action-form";
import { AvatarUploader } from "@/components/avatar-uploader";
import { Card, CardTitle, Input, PageHeader } from "@/components/ui";
import { changePasswordAction, updateProfileAction } from "@/app/actions/account";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireUser();

  return (
    <>
      <PageHeader title="My account" description={`${ROLE_LABELS[me.role]}${me.clientName ? ` · ${me.clientName}` : ""}`} />
      <Card className="mb-6">
        <CardTitle>Profile photo</CardTitle>
        <AvatarUploader name={me.name} src={me.avatarUrl} />
      </Card>

      <div className="grid items-start gap-6 *:min-w-0 lg:grid-cols-2">
        <Card>
          <CardTitle>Profile</CardTitle>
          <ActionForm action={updateProfileAction} submitLabel="Save profile">
            <Field name="email" label="Email">
              <Input id="email" value={me.email} disabled readOnly />
            </Field>
            <Field name="name" label="Name">
              <Input id="name" name="name" defaultValue={me.name} required />
            </Field>
            <Field name="phone" label="Phone">
              <Input id="phone" name="phone" type="tel" defaultValue={me.phone ?? ""} />
            </Field>
          </ActionForm>
        </Card>

        <Card>
          <CardTitle>Change password</CardTitle>
          <ActionForm action={changePasswordAction} submitLabel="Update password" pendingLabel="Updating…" resetOnSuccess>
            <Field name="currentPassword" label="Current password">
              <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" />
            </Field>
            <Field name="password" label="New password" hint="At least 8 characters, with a letter and a number.">
              <Input id="password" name="password" type="password" autoComplete="new-password" />
            </Field>
            <Field name="confirmPassword" label="Confirm new password">
              <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" />
            </Field>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}