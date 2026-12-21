import Link from "next/link";
import { formatPrice } from "@/lib/money";
import type { Card } from "@/server/storefront";
import { ProductImage } from "./product-image";

interface ProductGridProps {
  items: Card[];
}

export function ProductGrid({ items }: ProductGridProps) {
  return (
    <ul className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <li key={p.id} className="card-lift overflow-hidden rounded-2xl border border-line bg-white shadow-sm shadow-indigo-900/5">
          <Link href={`/product/${p.id}`} className="plain block">
            <div className="group relative overflow-hidden">
              <ProductImage src={p.image} alt={p.title} className="aspect-[3/4] w-full transition-transform duration-500 group-hover:scale-105" />
              {p.hoverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.hoverImage} alt="" loading="lazy" aria-hidden="true" className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity duration-200 md:block md:group-hover:opacity-100" />
              )}
            </div>
            <div className="space-y-1 p-3">
              <h3 className="line-clamp-2 text-sm">{p.title}</h3>
              <p className="inline-block rounded-full bg-brand px-3 py-0.5 text-lg font-extrabold text-white">{formatPrice(p.priceCents)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
