import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AgeFilter } from "@/components/age-filter";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { parseAges } from "@/lib/age-ranges";
import { getDb } from "@/server/db";
import { listProducts, rulesFromEnv } from "@/server/storefront";

const TITLES: Record<string, string> = { women: "قسم النساء", kids: "قسم الأطفال" };

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ages?: string; page?: string }>;
}

async function CategoryContent({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  if (!TITLES[slug]) notFound();
  const sp = await searchParams;
  const ages = slug === "kids" ? parseAges(sp.ages) : [];
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const base = `/category/${slug}`;
  const data = await listProducts(getDb(), { category: slug, ages, page }, rulesFromEnv());

  const hrefFor = (n: number) => {
    const qs = new URLSearchParams();
    if (ages.length) qs.set("ages", ages.join(","));
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      {slug === "kids" ? <AgeFilter base={base} selected={ages} /> : <div />}
      <div>
        <h1 className="text-2xl font-bold">{TITLES[slug]}</h1>
        <p className="mb-4 text-sm text-muted">{data.total} منتجًا · الأسعار بالدولار الأمريكي</p>
        {data.items.length === 0 ? (
          <EmptyState>
            {data.noRate ? (
              "الأسعار قيد التحديث، عد بعد قليل."
            ) : ages.length ? (
              <span>
                لا توجد منتجات بهذا العمر.{" "}
                <a href={base} className="inline font-bold text-brand underline">إلغاء الفلتر</a>
              </span>
            ) : (
              "لا توجد منتجات في هذا القسم بعد."
            )}
          </EmptyState>
        ) : (
          <>
            <ProductGrid items={data.items} />
            <Pagination page={data.page} pages={data.pages} hrefFor={hrefFor} />
          </>
        )}
      </div>
    </div>
  );
}

export default function CategoryPage(props: Props) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <CategoryContent {...props} />
    </Suspense>
  );
}
