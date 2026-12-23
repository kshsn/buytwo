import Link from "next/link";
import { COLLECTIONS } from "@/lib/collections";
import { CATEGORIES } from "@/lib/categories";
import { CategoryMenu } from "./category-menu";

// Menu bar under the header: the "الأقسام" mega menu button, then the main categories
// (as many as fit; the full list is always inside the mega menu).
export function CategoryBar() {
  return (
    <nav aria-label="الأقسام" className="relative border-t border-white/10 bg-[#120f3a]">
      <div className="mx-auto flex max-w-6xl items-center px-1 text-sm font-semibold text-white">
        <CategoryMenu />
        <ul className="flex h-11 min-w-0 flex-1 flex-wrap items-center gap-x-1 overflow-hidden">
          <li className="hidden md:block">
            <Link href="/picks" className="inline-flex items-center whitespace-nowrap rounded-full bg-brand px-3 py-1 transition-colors hover:bg-brand-dark">اختيارنا</Link>
          </li>
          {COLLECTIONS.map((c) => (
            <li key={c.slug} className="hidden md:block">
              <Link href={`/collection/${c.slug}`} className="inline-flex items-center whitespace-nowrap rounded-full bg-brand px-3 py-1 transition-colors hover:bg-brand-dark">{c.name}</Link>
            </li>
          ))}
          {CATEGORIES.slice(0, 5).map((c) => (
            <li key={c.slug} className="hidden md:block">
              <Link href={`/category/${c.slug}`} className="inline-flex items-center whitespace-nowrap rounded-full px-3 transition-colors hover:bg-white/15">{c.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
