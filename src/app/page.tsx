import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Banner } from "@/components/banner";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { ProductGrid } from "@/components/product-grid";
import { getDb } from "@/server/db";
import { listProducts, rulesFromEnv } from "@/server/storefront";

async function Popular() {
  await connection();
  const { items, noRate } = await listProducts(getDb(), {}, rulesFromEnv());
  if (items.length === 0) {
    return <EmptyState>{noRate ? "الأسعار قيد التحديث، عد بعد قليل." : "لا توجد منتجات بعد."}</EmptyState>;
  }
  return <ProductGrid items={items.slice(0, 8)} />;
}

export default function Home() {
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <Banner />
      </Suspense>

      <section className="rounded bg-brand-tint p-6 text-center sm:p-10">
        <h1 className="text-3xl font-extrabold text-brand-dark">تسوّق من مصر ونوصّلها لك إلى اليمن</h1>
        <p className="mt-2 text-muted">منتجات النساء والأطفال. اطلب عبر واتساب، وتصلك خلال أسبوع من تأكيد الدفع.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link href="/category/women" className="plain flex min-h-32 flex-col items-center justify-center rounded bg-brand p-6 text-white">
            <span className="text-2xl font-extrabold">نساء</span>
            <span className="text-sm">عبايات · فساتين · حجاب</span>
          </Link>
          <Link href="/category/kids" className="plain flex min-h-32 flex-col items-center justify-center rounded bg-kids p-6 text-white">
            <span className="text-2xl font-extrabold">أطفال</span>
            <span className="text-sm">بنات · أولاد · رضّع</span>
          </Link>
        </div>
        <p className="mt-4 text-sm">اطلب قطعتين أو أكثر ويقلّ سعر كل قطعة تلقائيًا في السلة</p>
      </section>

      <section aria-labelledby="popular">
        <h2 id="popular" className="mb-3 text-xl font-bold">الأكثر طلبًا</h2>
        <Suspense fallback={<GridSkeleton />}>
          <Popular />
        </Suspense>
      </section>
    </div>
  );
}
