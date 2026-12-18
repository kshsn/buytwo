"use client";

import Link from "next/link";
import { useCart } from "@/lib/use-cart";

export function CartLink() {
  const { cart } = useCart();
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  return (
    <Link href="/cart" className="inline-flex items-center gap-1 px-1" aria-label={`السلة، ${count} قطعة`}>
      السلة
      {count > 0 && <span className="rounded-full bg-white px-2 text-sm font-bold text-brand">{count}</span>}
    </Link>
  );
}
