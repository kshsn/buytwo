import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { getCollection } from "@/lib/collections";
import { getDb } from "@/server/db";
import { listProducts, rulesFromEnv } from "@/server/storefront";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function CollectionContent({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const col = getCollection(slug);
  if (!col) notFound();
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const data = await listProducts(getDb(), { collection: col.slug, page }, rulesFromEnv());
  const hrefFor = (n: number) => (n > 1 ? `/collection/${slug}?page=${n}` : `/collection/${slug}`);

  return (
    <div>
      <h1 className="text-2xl font-bold">{col.name}</h1>
      <p className="mb-4 text-sm text-muted">{col.blurb} · {data.total} منتجًا · الأسعار بالدولار الأمريكي</p>
      {data.items.length === 0 ? (
        <EmptyState>{data.noRate ? "الأسعار قيد التحديث، عد بعد قليل." : "لا توجد منتجات في هذا القسم بعد."}</EmptyState>
      ) : (
        <>
          <ProductGrid items={data.items} />
          <Pagination page={data.page} pages={data.pages} hrefFor={hrefFor} />
        </>
      )}
    </div>
  );
}

export default function CollectionPage(props: Props) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <CollectionContent {...props} />
    </Suspense>
  );
}
