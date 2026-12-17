// File: src/components/shop-table.tsx
import type { Shop } from "@/db/schema";
import { PLATFORM_LABELS, formatDate } from "@/lib/utils";
import { SubmitButton } from "./confirm-button";
import { EmptyState, StatusBadge, Table, Td, Th } from "./ui";

export function ShopTable({
  shops,
  deleteAction,
  emptyDescription = "Add the brand's TikTok Shops and YouTube channels.",
}: {
  shops: Shop[];
  deleteAction?: (shopId: string) => Promise<void>;
  emptyDescription?: string;
}) {
  if (shops.length === 0) {
    return <EmptyState title="No shops or channels yet" description={emptyDescription} />;
  }
  return (
    <Table>
      <thead>
        <tr>
          <Th>Name</Th>
          <Th>Platform</Th>
          <Th>Region</Th>
          <Th>Status</Th>
          <Th>Added</Th>
          {deleteAction && <Th />}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {shops.map((s) => (
          <tr key={s.id}>
            <Td>
              <p className="font-medium text-ink">{s.name}</p>
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="text-xs text-brand hover:underline">
                  {s.url.replace(/^https?:\/\//, "").slice(0, 40)}
                </a>
              )}
            </Td>
            <Td>{PLATFORM_LABELS[s.platform]}</Td>
            <Td>{s.region ?? "—"}</Td>
            <Td>
              <StatusBadge status={s.status} />
            </Td>
            <Td className="text-xs text-muted">{formatDate(s.createdAt)}</Td>
            {deleteAction && (
              <Td className="text-right">
                <form action={deleteAction.bind(null, s.id)}>
                  <SubmitButton variant="ghost" confirmText={`Remove ${s.name}?`}>
                    Remove
                  </SubmitButton>
                </form>
              </Td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}