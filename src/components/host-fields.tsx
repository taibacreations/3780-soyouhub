// File: src/components/host-fields.tsx
import Link from "next/link";
import type { Host } from "@/db/schema";
import { Field } from "./action-form";
import { Checkbox, FormSection, Input, Select, Textarea } from "./ui";

export function HostFields({
  host,
  clientOptions,
  linkedClientIds = [],
}: {
  host?: Host;
  clientOptions: { id: string; companyName: string }[];
  linkedClientIds?: string[];
}) {
  const linked = new Set(linkedClientIds);
  return (
    <>
      <FormSection title="Profile" description="How the host appears to the team and to brands.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="displayName" label="Name">
            <Input id="displayName" name="displayName" defaultValue={host?.displayName} required />
          </Field>
          <Field name="status" label="Status">
            <Select
              id="status"
              name="status"
              defaultValue={host?.status ?? "ACTIVE"}
              options={[
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive", hint: "Can't sign in or be booked" },
              ]}
            />
          </Field>
          <Field name="email" label="Email" hint="Needed to invite the host to log in.">
            <Input id="email" name="email" type="email" defaultValue={host?.email ?? ""} />
          </Field>
          <Field name="phone" label="Phone">
            <Input id="phone" name="phone" type="tel" placeholder="+971" defaultValue={host?.phone ?? ""} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Social handles" description="The accounts this host goes live from.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="tiktokHandle" label="TikTok">
            <Input id="tiktokHandle" name="tiktokHandle" placeholder="@handle" defaultValue={host?.tiktokHandle ?? ""} />
          </Field>
          <Field name="youtubeHandle" label="YouTube">
            <Input id="youtubeHandle" name="youtubeHandle" placeholder="@channel" defaultValue={host?.youtubeHandle ?? ""} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Brands" description="Brands this host runs live sessions for. They'll see this host on their dashboard.">
        {clientOptions.length === 0 ? (
          <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-muted">
            No clients yet.{" "}
            <Link href="/admin/clients/new" className="font-semibold text-brand hover:underline">
              Add a client
            </Link>{" "}
            first, then link it here.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {clientOptions.map((c) => (
              <Checkbox key={c.id} name="clientIds" value={c.id} defaultChecked={linked.has(c.id)} label={c.companyName} />
            ))}
          </div>
        )}
      </FormSection>

      <FormSection title="Internal notes" description="Only the SoYou Hub team can see these.">
        <Field name="notes" label="Notes">
          <Textarea id="notes" name="notes" defaultValue={host?.notes ?? ""} placeholder="Languages, categories they're best at, availability" />
        </Field>
      </FormSection>
    </>
  );
}