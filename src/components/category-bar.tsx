import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

// Horizontal scrolling menu under the header, like a marketplace category bar.
export function CategoryBar() {
  return (
    <nav aria-label="الأقسام" className="border-t border-white/15 bg-ink">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 text-sm font-semibold text-white">
        <li><Link href="/" className="inline-flex items-center whitespace-nowrap px-3">الرئيسية</Link></li>
        {CATEGORIES.map((c) => (
          <li key={c.slug}>
            <Link href={`/category/${c.slug}`} className="inline-flex items-center whitespace-nowrap px-3">{c.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
