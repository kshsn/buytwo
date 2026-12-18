import Link from "next/link";
import type { MenuCategory } from "@/server/menu";
import { ProductImage } from "./product-image";

interface MenuCirclesProps {
  category: MenuCategory;
  onNavigate: () => void;
}

// Round shortcuts of one category: "view all" first, then each sub-category with a product photo.
export function MenuCircles({ category, onNavigate }: MenuCirclesProps) {
  const base = `/category/${category.slug}`;
  const items = [
    { key: "all", name: `كل ${category.name}`, href: base, image: category.image },
    ...category.subs.map((s) => ({ key: s.q, name: s.name, href: `${base}?q=${encodeURIComponent(s.q)}`, image: s.image })),
  ];
  return (
    <ul className="stagger grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
      {items.map((i) => (
        <li key={i.key}>
          <Link href={i.href} onClick={onNavigate} className="plain group flex flex-col items-center gap-1 text-center">
            <ProductImage src={i.image} alt="" className="h-16 w-16 rounded-full object-cover shadow ring-2 ring-line transition-all duration-300 group-hover:scale-110 group-hover:ring-brand sm:h-20 sm:w-20" />
            <span className="text-xs font-bold leading-tight transition-colors group-hover:text-brand sm:text-sm">{i.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
