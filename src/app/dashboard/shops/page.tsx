// File: src/app/dashboard/shops/page.tsx
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { ShopForm } from "@/components/shop-form";
import { ShopTable } from "@/components/shop-table";
import { Alert, Card, CardTitle, PageHeader } from "@/components/ui";
import { addOwnShopAction, deleteOwnShopAction } from "@/app/actions/clients";

export const metadata = { title: "Shops & channels" };

export default async function ClientShopsPage() {
  const me = await requireRole(["CLIENT"]);
  const rows = await db.query.shops.findMany({ where: eq(shops.clientId, me.clientId!), orderBy: desc(shops.createdAt) });

  return (
    <>
      <PageHeader title="Shops & channels" description="All TikTok Shops and YouTube channels for your brand." />
      <div className="space-y-6">
        <Alert tone="info">
          Connecting your TikTok Shop and YouTube accounts is coming next. For now, add your shops and channels here so our team can prepare them.
        </Alert>
        <Card>
          <CardTitle>Your shops & channels</CardTitle>
          <ShopTable shops={rows} deleteAction={deleteOwnShopAction} emptyDescription="Add your first TikTok Shop or YouTube channel below." />
        </Card>
        <Card>
          <CardTitle>Add a shop or channel</CardTitle>
          <ShopForm action={addOwnShopAction} />
        </Card>
      </div>
    </>
  );
}