import Link from "next/link";
import { formatUsd } from "@/lib/money";
import type { Card } from "@/server/storefront";
import { ProductImage } from "./product-image";

interface ProductGridProps {
  items: Card[];
}

export function ProductGrid({ items }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <li key={p.id} className="overflow-hidden rounded border border-line bg-white">
          <Link href={`/product/${p.id}`} className="plain block">
            <ProductImage src={p.image} alt={p.title} className="aspect-[3/4] w-full" />
            <div className="space-y-1 p-3">
              <h3 className="line-clamp-2 text-sm">{p.title}</h3>
              <p className="font-bold text-brand">{formatUsd(p.priceCents)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
