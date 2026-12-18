import { Suspense } from "react";
import { connection } from "next/server";
import { Banner } from "@/components/banner";
import { CategoryCircles } from "@/components/category-circles";
import { CategoryRail } from "@/components/category-rail";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { ProductGrid } from "@/components/product-grid";
import { CATEGORIES } from "@/lib/categories";
import { getDb } from "@/server/db";
import { categoryCovers, listProducts, rulesFromEnv } from "@/server/storefront";

async function Shelves() {
  await connection();
  const db = getDb();
  const rules = rulesFromEnv();
  const covers = await categoryCovers(db, CATEGORIES.map((c) => c.slug));
  const { items, noRate } = await listProducts(db, {}, rules);
  if (items.length === 0) {
    return <EmptyState>{noRate ? "الأسعار قيد التحديث، عد بعد قليل." : "لا توجد منتجات بعد."}</EmptyState>;
  }
  const rails = await Promise.all(
    CATEGORIES.filter((c) => (covers.find((v) => v.slug === c.slug)?.count ?? 0) > 0).map(async (c) => ({
      c, items: (await listProducts(db, { category: c.slug }, rules)).items.slice(0, 8),
    })),
  );
  return (
    <>
      <CategoryCircles covers={covers} />
      <section aria-labelledby="popular">
        <h2 id="popular" className="mb-3 text-xl font-bold">الأكثر طلبًا</h2>
        <ProductGrid items={items.slice(0, 8)} />
      </section>
      {rails.map((r) => <CategoryRail key={r.c.slug} slug={r.c.slug} name={r.c.name} items={r.items} />)}
    </>
  );
}

export default function Home() {
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <Banner />
      </Suspense>

      <section className="rounded bg-ink p-6 text-center text-white sm:p-10">
        <h1 className="text-3xl font-extrabold">تسوّق من مصر ونوصّلها لك إلى اليمن</h1>
        <p className="mt-2 text-white/80">أزياء وأحذية وحقائب وجمال ومنزل. اطلب عبر واتساب، وتصلك خلال أسبوع من تأكيد الدفع.</p>
        <p className="mt-3 inline-block rounded bg-brand px-4 py-1 text-sm font-bold">اطلب أكثر من قطعة ويقلّ سعر القطع الإضافية تلقائيًا</p>
      </section>

      <Suspense fallback={<GridSkeleton />}>
        <Shelves />
      </Suspense>
    </div>
  );
}
