// File: src/components/shop-form.tsx
import type { ActionState } from "@/lib/utils";
import { ActionForm, Field } from "./action-form";
import { Input, Select } from "./ui";

/** Add a TikTok Shop or YouTube channel. Connecting the account comes in Milestone 2. */
export function ShopForm({ action }: { action: (prev: ActionState, formData: FormData) => Promise<ActionState> }) {
  return (
    <ActionForm action={action} submitLabel="Add shop / channel" pendingLabel="Adding…" resetOnSuccess>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="platform" label="Platform">
          <Select
            id="platform"
            name="platform"
            defaultValue="TIKTOK_SHOP"
            options={[
              { value: "TIKTOK_SHOP", label: "TikTok Shop" },
              { value: "YOUTUBE", label: "YouTube channel" },
            ]}
          />
        </Field>
        <Field name="name" label="Shop / channel name">
          <Input id="name" name="name" required />
        </Field>
        <Field name="url" label="Link (optional)">
          <Input id="url" name="url" type="url" placeholder="https://" />
        </Field>
        <Field name="region" label="Region / market (optional)">
          <Input id="region" name="region" placeholder="e.g. UAE" />
        </Field>
      </div>
    </ActionForm>
  );
}