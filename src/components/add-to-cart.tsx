"use client";

import Link from "next/link";
import { useState } from "react";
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
        <p role="status" className="text-sm">
          تمت الإضافة. <Link href="/cart" className="inline font-bold text-brand underline">عرض السلة</Link>
        </p>
      )}
    </div>
  );
}
