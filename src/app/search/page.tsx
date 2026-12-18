import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { PageHero } from "@/components/page-hero";
import { getDb } from "@/server/db";
import { listProducts, rulesFromEnv } from "@/server/storefront";

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function SearchContent({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  if (!q) return <EmptyState>اكتب كلمة للبحث عن منتج.</EmptyState>;

  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const data = await listProducts(getDb(), { q, page }, rulesFromEnv());
  if (data.items.length === 0) {
    return (
      <EmptyState>
        <p>{data.noRate ? "الأسعار قيد التحديث، عد بعد قليل." : `لا توجد نتائج لـ «${q}».`}</p>
        <p className="mt-2 flex justify-center gap-4">
          <Link href="/category/women" className="inline font-bold text-brand underline">نساء</Link>
          <Link href="/category/kids" className="inline font-bold text-brand underline">أطفال</Link>
        </p>
      </EmptyState>
    );
  }
  return (
    <>
      <p className="mb-4 text-sm text-muted">{data.total} نتيجة لـ «{q}»</p>
      <ProductGrid items={data.items} />
      <Pagination page={data.page} pages={data.pages} hrefFor={(n) => `/search?q=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ""}`} />
    </>
  );
}

export default function SearchPage(props: Props) {
  return (
    <div>
      <PageHero title="نتائج البحث" />
      <Suspense fallback={<GridSkeleton />}>
        <SearchContent {...props} />
      </Suspense>
    </div>
  );
}
