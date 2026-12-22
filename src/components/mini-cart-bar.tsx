"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cartTotals } from "@/lib/cart";
import { formatPrice } from "@/lib/money";
import { useCart } from "@/lib/use-cart";

// Phones only: once something is in the cart, a bar stays at the bottom of every page with the
// total and a button straight to checkout, so nobody has to hunt for the cart link.
// The cart page has its own bar, so this one stays out of its way (and out of the admin).
export function MiniCartBar() {
  const { cart } = useCart();
  const path = usePathname();
  const totals = cartTotals(cart);
  if (totals.count === 0 || path.startsWith("/cart") || path.startsWith("/admin")) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.12)] md:hidden">
      <p className="text-sm leading-tight">
        <span className="block text-muted">سلتك · {totals.count} قطعة</span>
        <strong className="text-lg text-brand">{formatPrice(totals.totalCents)}</strong>
      </p>
      <Link href="/cart" className="inline-flex min-h-12 items-center rounded-full bg-wa px-6 font-extrabold text-white">
        إتمام الطلب
      </Link>
    </div>
  );
}
