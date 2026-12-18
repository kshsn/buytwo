import type { Card } from "@/server/storefront";
import { ProductGrid } from "./product-grid";

interface RelatedProductsProps {
  items: Card[];
}

// "You may also like": other products from the same category, shown under the product.
export function RelatedProducts({ items }: RelatedProductsProps) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="related" className="mt-10">
      <h2 id="related" className="mb-3 text-xl font-bold">قد يعجبك أيضًا</h2>
      <ProductGrid items={items} />
    </section>
  );
}
