import Link from "next/link";
import { formatPrice } from "@/lib/money";
import type { Card } from "@/server/storefront";
import { ProductImage } from "./product-image";

interface CategoryRailProps {
  href: string;
  name: string;
  items: Card[];
}

// A scrolling row of products for one category, with a "see all" link.
export function CategoryRail({ href, name, items }: CategoryRailProps) {
  if (items.length === 0) return null;
  return (
    <section aria-label={name} className="rounded-2xl bg-white p-4 shadow-md shadow-indigo-900/10">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="border-s-4 border-indigo-500 ps-2 text-xl font-extrabold">{name}</h2>
        <Link href={href} className="inline rounded-full bg-brand-tint px-3 py-1 text-sm font-bold text-brand transition-colors hover:bg-brand hover:text-white">عرض الكل ‹</Link>
      </div>
      <ul className="flex gap-3 overflow-x-auto pb-1">
        {items.map((p) => (
          <li key={p.id} className="card-lift w-32 shrink-0 overflow-hidden rounded-lg sm:w-40">
            <Link href={`/product/${p.id}`} className="plain block">
              <ProductImage src={p.image} alt={p.title} className="aspect-[3/4] w-full" />
              <p className="py-1 text-center font-extrabold text-brand">{formatPrice(p.priceCents)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
