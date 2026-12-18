import Link from "next/link";
import { formatUsd } from "@/lib/money";
import type { Card } from "@/server/storefront";
import { ProductImage } from "./product-image";

interface CategoryRailProps {
  slug: string;
  name: string;
  items: Card[];
}

// A scrolling row of products for one category, with a "see all" link.
export function CategoryRail({ slug, name, items }: CategoryRailProps) {
  if (items.length === 0) return null;
  return (
    <section aria-label={name} className="rounded bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-bold">{name}</h2>
        <Link href={`/category/${slug}`} className="inline text-sm font-bold text-brand">عرض الكل ‹</Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1">
        {items.map((p) => (
          <li key={p.id} className="w-32 shrink-0 sm:w-40">
            <Link href={`/product/${p.id}`} className="plain block">
              <ProductImage src={p.image} alt={p.title} className="aspect-[3/4] w-full rounded" />
              <p className="mt-1 font-bold text-brand">{formatUsd(p.priceCents)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
