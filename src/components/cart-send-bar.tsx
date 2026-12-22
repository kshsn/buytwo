"use client";

import { createPortal } from "react-dom";
import { formatPrice } from "@/lib/money";

interface CartSendBarProps {
  formId: string;
  totalCents: number;
  sending: boolean;
}

// Phones only: total and send button stay at the bottom of the screen while the form is filled.
// Rendered on <body> because the page's fade-in animation keeps a transform, which would make
// "fixed" stick to the page instead of the screen. The button submits the cart form by its id.
export function CartSendBar({ formId, totalCents, sending }: CartSendBarProps) {
  return createPortal(
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.12)] md:hidden">
      <p className="text-sm leading-tight">
        <span className="block text-muted">الإجمالي</span>
        <strong className="text-lg text-brand">{formatPrice(totalCents)}</strong>
      </p>
      <button type="submit" form={formId} disabled={sending} className="min-h-12 rounded-full bg-wa px-6 font-extrabold text-white disabled:opacity-60">
        {sending ? "جارٍ الحفظ…" : "إتمام الطلب"}
      </button>
    </div>,
    document.body,
  );
}
