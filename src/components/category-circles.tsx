import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import type { Cover } from "@/server/storefront";
import { ProductImage } from "./product-image";

interface CategoryCirclesProps {
  covers: Cover[];
}

// Round category shortcuts, each with a photo of a product from that category.
export function CategoryCircles({ covers }: CategoryCirclesProps) {
  const shown = CATEGORIES.filter((c) => (covers.find((v) => v.slug === c.slug)?.count ?? 0) > 0);
  if (shown.length === 0) return null;
  return (
    <nav aria-label="تسوّق حسب القسم">
      <ul className="flex gap-4 overflow-x-auto pb-2">
        {shown.map((c) => (
          <li key={c.slug} className="w-20 shrink-0 text-center sm:w-24">
            <Link href={`/category/${c.slug}`} className="plain flex flex-col items-center gap-1">
              <ProductImage src={covers.find((v) => v.slug === c.slug)?.image ?? null} alt="" className="h-16 w-16 rounded-full border border-line sm:h-20 sm:w-20" />
              <span className="text-xs font-semibold leading-tight">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
