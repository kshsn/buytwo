import { Suspense } from "react";
import { connection } from "next/server";
import { Banner } from "@/components/banner";
import { CategoryCircles } from "@/components/category-circles";
import { CategoryRail } from "@/components/category-rail";
import { EmptyState } from "@/components/empty-state";
import { GridSkeleton } from "@/components/grid-skeleton";
import { ProductGrid } from "@/components/product-grid";
import { COLLECTIONS } from "@/lib/collections";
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
  const lists = await Promise.all(
    COLLECTIONS.map(async (c) => ({ c, all: (await listProducts(db, { collection: c.slug }, rules)).items })),
  );
  // "offers" contains every "deals" product, so give each product to one shelf only (the most specific first).
  const seen = new Set<string>();
  const picked = new Map<string, typeof lists[number]["all"]>();
  for (const slug of ["deals", "offers", "top-rated"]) {
    const l = lists.find((x) => x.c.slug === slug);
    if (!l) continue;
    const take = l.all.filter((p) => !seen.has(p.id)).slice(0, 8);
    take.forEach((p) => seen.add(p.id));
    picked.set(slug, take);
  }
  const shelves = lists.map((l) => ({ c: l.c, items: picked.get(l.c.slug) ?? [] })).filter((s) => s.items.length > 0);
  return (
    <>
      <CategoryCircles covers={covers} />
      <section aria-labelledby="popular">
        <h2 id="popular" className="mb-3 text-xl font-bold">الأكثر طلبًا</h2>
        <ProductGrid items={items.slice(0, 8)} />
      </section>
      {shelves.map((s) => <CategoryRail key={s.c.slug} href={`/collection/${s.c.slug}`} name={s.c.name} items={s.items} />)}
      {rails.map((r) => <CategoryRail key={r.c.slug} href={`/category/${r.c.slug}`} name={r.c.name} items={r.items} />)}
    </>
  );
}

export default function Home() {
  return (
    <div className="space-y-8">
      <Suspense fallback={null}>
        <Banner />
      </Suspense>

      <section className="shiny rounded-3xl bg-[radial-gradient(circle_at_20%_20%,#6d4bd8_0,transparent_45%),radial-gradient(circle_at_85%_80%,#2b6fe0_0,transparent_45%),linear-gradient(135deg,#0d0b2e,#1c1757_60%,#2a1f7a)] p-8 text-center text-white shadow-xl sm:p-12">
        <h1 className="text-3xl font-extrabold drop-shadow sm:text-4xl">تسوّق من مصر ونوصّلها لك إلى اليمن</h1>
        <p className="mt-2 text-white/80">أزياء وأحذية وحقائب وجمال ومنزل. اطلب عبر واتساب، وتصلك خلال أسبوع من تأكيد الدفع.</p>
        <p className="float mt-4 inline-block rounded-full bg-brand px-5 py-1.5 text-sm font-extrabold text-white shadow-lg shadow-brand/40">اطلب أكثر من قطعة ويقلّ سعر القطع الإضافية تلقائيًا</p>
      </section>

      <Suspense fallback={<GridSkeleton />}>
        <Shelves />
      </Suspense>
    </div>
  );
}
