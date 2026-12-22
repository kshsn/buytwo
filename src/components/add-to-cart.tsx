"use client";

import Link from "next/link";
import { useState } from "react";
import { track } from "@/lib/track";
import { useCart } from "@/lib/use-cart";

interface AddToCartProps {
  productId: string;
  title: string;
  image: string | null;
  code: string;
  sizes: string[];
  singleCents: number;
  multiCents: number;
}

export function AddToCart(p: AddToCartProps) {
  const { add } = useCart();
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  function onAdd() {
    if (p.sizes.length > 0 && !size) {
      setError("اختر المقاس أولًا");
      return;
    }
    setError("");
    add({ productId: p.productId, title: p.title, image: p.image, code: p.code, size, quantity: 1, singleCents: p.singleCents, multiCents: p.multiCents });
    setAdded(true);
    track("add_to_cart");
  }

  return (
    <div className="space-y-3">
      {p.sizes.length > 0 && (
        <fieldset>
          <legend className="mb-2 font-bold">اختر المقاس</legend>
          <div className="flex flex-wrap gap-2">
            {p.sizes.map((s) => (
              <label key={s} className={`cursor-pointer rounded border px-3 py-2 text-sm ${size === s ? "border-brand bg-brand-tint font-bold" : "border-line bg-white"}`}>
                <input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} className="sr-only" />
                {s}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {error && <p role="alert" className="text-sm text-brand-dark">{error}</p>}
      <button type="button" onClick={onAdd} className="shiny w-full rounded-full bg-gradient-to-l from-brand to-brand-dark px-6 py-3 text-lg font-extrabold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-95">أضف إلى السلة</button>
      {added && (
        <div role="status" className="space-y-2 rounded-lg border border-wa bg-white p-3 text-center">
          <p className="font-bold text-wa">✓ تمت إضافة المنتج إلى السلة</p>
          <Link href="/cart" className="flex min-h-12 items-center justify-center rounded-full bg-wa px-6 font-extrabold text-white">إتمام الطلب الآن</Link>
          <p className="text-sm text-muted">أو تابع التسوّق وأضف قطعة ثانية بسعر أقل.</p>
        </div>
      )}
    </div>
  );
}
