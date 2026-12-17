// File: src/components/client-fields.tsx
import type { Client } from "@/db/schema";
import { Field } from "./action-form";
import { FormSection, Input, Textarea } from "./ui";

/** Shared fields for creating / editing a client, grouped into sections. */
export function ClientFields({ client }: { client?: Client }) {
  return (
    <>
      <FormSection title="Brand" description="The brand or company you'll run live sessions for.">
        <Field name="companyName" label="Brand / company name">
          <Input id="companyName" name="companyName" defaultValue={client?.companyName} placeholder="e.g. Glow Cosmetics" required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="website" label="Website">
            <Input id="website" name="website" type="url" placeholder="https://" defaultValue={client?.website ?? ""} />
          </Field>
          <Field name="country" label="Country">
            <Input id="country" name="country" placeholder="e.g. UAE" defaultValue={client?.country ?? ""} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Main contact" description="The person we talk to at the brand. Invites and approvals go to this email.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="contactName" label="Full name">
            <Input id="contactName" name="contactName" defaultValue={client?.contactName ?? ""} />
          </Field>
          <Field name="phone" label="Phone">
            <Input id="phone" name="phone" type="tel" placeholder="+971" defaultValue={client?.phone ?? ""} />
          </Field>
        </div>
        <Field name="email" label="Email">
          <Input id="email" name="email" type="email" placeholder="name@brand.com" defaultValue={client?.email} required />
        </Field>
      </FormSection>

      <FormSection title="Internal notes" description="Only the SoYou Hub team can see these.">
        <Field name="notes" label="Notes">
          <Textarea id="notes" name="notes" defaultValue={client?.notes ?? ""} placeholder="Commission terms, preferred hosts, anything the team should know" />
        </Field>
      </FormSection>
    </>
  );
}