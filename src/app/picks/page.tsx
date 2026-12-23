import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { PageHero } from "@/components/page-hero";
import { ProductGrid } from "@/components/product-grid";
import { ShareWhatsappButton } from "@/components/share-whatsapp-button";
import { PICKS_SHARE_LINES } from "@/lib/whatsapp";
import { getDb } from "@/server/db";
import { listPicks } from "@/server/picks";
import { rulesFromEnv } from "@/server/storefront";

export const metadata: Metadata = {
  title: "اختيارنا",
  description: "منتجات مختارة من مصر بتقييمات عالية، توصل إلى اليمن خلال أسبوع.",
};

async function PicksContent() {
  await connection();
  const { items, noRate } = await listPicks(getDb(), rulesFromEnv());

  return (
    <div>
      <PageHero title="اختيارنا" subtitle="منتجات مختارة بتقييمات عالية من مشتري المتجر الأصلي · الأسعار بالريال السعودي" />
      {items.length === 0 ? (
        <EmptyState>{noRate ? "الأسعار قيد التحديث، عد بعد قليل." : "لا توجد منتجات في هذا القسم بعد."}</EmptyState>
      ) : (
        <>
          <ProductGrid items={items} />
          <div className="mx-auto mt-6 max-w-sm">
            <ShareWhatsappButton lines={PICKS_SHARE_LINES} label="أرسل هذه الصفحة لصديق على واتساب" />
          </div>
        </>
      )}
    </div>
  );
}

export default function PicksPage() {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <PicksContent />
    </Suspense>
  );
}
