import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AgeFilter } from "@/components/age-filter";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { PageHero } from "@/components/page-hero";
import { Pagination } from "@/components/pagination";
import { ProductGrid } from "@/components/product-grid";
import { getCategory } from "@/lib/categories";
import { parseAges } from "@/lib/age-ranges";
import { getDb } from "@/server/db";
import { listProducts, rulesFromEnv } from "@/server/storefront";


interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ages?: string; page?: string; q?: string }>;
}

async function CategoryContent({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const cat = getCategory(slug);
  if (!cat) notFound();
  const sp = await searchParams;
  const ages = cat.ages ? parseAges(sp.ages) : [];
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = (sp.q ?? "").trim().slice(0, 40);
  const shortcut = cat.subs.find((s) => s.q === q)?.name;
  const base = `/category/${slug}`;
  const data = await listProducts(getDb(), { category: slug, ages, page, q: q || undefined }, rulesFromEnv());

  const hrefFor = (n: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (ages.length) qs.set("ages", ages.join(","));
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className={cat.ages ? "grid gap-6 lg:grid-cols-[16rem_1fr]" : ""}>
      {cat.ages && <AgeFilter base={base} selected={ages} />}
      <div>
        <PageHero title={`${cat.name}${shortcut ? ` · ${shortcut}` : ""}`} subtitle={`${data.total} منتجًا · الأسعار بالدولار الأمريكي`} />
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
