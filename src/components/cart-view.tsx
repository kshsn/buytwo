"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { cartTotals } from "@/lib/cart";
import { reportOrderConversion } from "@/lib/ads-conversion";
import { CITIES } from "@/lib/cities";
import { normalizeDigits } from "@/lib/digits";
import { formatPrice } from "@/lib/money";
import { track } from "@/lib/track";
import { useCart } from "@/lib/use-cart";
import { CartSendBar } from "./cart-send-bar";
import { PayNowBox } from "./pay-now-box";
import { ProductImage } from "./product-image";

type Phase = "idle" | "sending" | "error" | "invalid" | "unavailable" | "sent";

export function CartView() {
  const { cart, setQty, remove, clear } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [link, setLink] = useState<string | null>(null);
  const [pay, setPay] = useState<{ wallet: string | null; ref: string | null; total: string } | null>(null);
  const keyRef = useRef<string | null>(null); // one key per cart, so a double tap saves one order
  const totals = cartTotals(cart);
  const started = useRef(false); // form touched
  const filled = useRef(new Set<string>()); // fields already reported as filled

  // Funnel tracking: only that a step happened, never what was typed.
  function isField(t: EventTarget): t is HTMLInputElement | HTMLSelectElement {
    return (t instanceof HTMLInputElement || t instanceof HTMLSelectElement) && ["name", "phone", "city"].includes(t.name);
  }
  function onFocus(e: React.FocusEvent) {
    if (started.current || !isField(e.target)) return;
    started.current = true;
    track("form_start");
  }
  function onBlur(e: React.FocusEvent) {
    if (!isField(e.target) || !e.target.value.trim() || filled.current.has(e.target.name)) return;
    filled.current.add(e.target.name);
    track(`field_${e.target.name}` as "field_name" | "field_phone" | "field_city");
  }
  function onInvalid(e: React.FormEvent) {
    if (isField(e.target)) track("submit_blocked", undefined, e.target.name);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (phase === "sending") return;
    track("submit_ok");
    keyRef.current ??= crypto.randomUUID();
    setPhase("sending");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: keyRef.current, customerName: name, phone, city,
          items: cart.map((l) => ({ productId: l.productId, size: l.size, quantity: l.quantity })),
        }),
      });
      if (res.status === 409) { track("submit_error", undefined, "unavailable"); return setPhase("unavailable"); }
      if (res.status === 400) { track("submit_error", undefined, "invalid"); return setPhase("invalid"); }
      if (!res.ok) { track("submit_error", undefined, "server"); return setPhase("error"); }
      const data: { whatsapp: string | null; wallet?: string | null; ref?: string; totalCents?: number } = await res.json();
      track("order_placed");
      setLink(data.whatsapp);
      setPay({ wallet: data.wallet ?? null, ref: data.ref ?? null, total: formatPrice(data.totalCents ?? totals.totalCents) });
      clear();
      setPhase("sent");
      const wa = data.whatsapp;
      reportOrderConversion(() => { if (wa) window.location.href = wa; });
    } catch {
      track("submit_error", undefined, "network");
      setPhase("error");
    }
  }

  if (phase === "sent") {
    return (
      <div className="space-y-3 rounded border border-line bg-white p-6 text-center" role="status">
        <h2 className="text-xl font-bold">تم حفظ طلبك</h2>
        {link ? (
          <a href={link} className="inline-block rounded bg-wa px-6 py-3 font-bold text-white">افتح واتساب لإرسال الطلب</a>
        ) : (
          <p>تعذّر فتح واتساب، تواصل معنا وسنكمل طلبك.</p>
        )}
        {pay && <PayNowBox wallet={pay.wallet} orderRef={pay.ref} total={pay.total} />}
        <p><Link href="/payment" className="inline font-bold text-brand underline">طريقة الدفع</Link></p>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="rounded border border-line bg-white p-8 text-center">
        <p className="mb-3">سلتك فارغة.</p>
        <Link href="/category/women" className="inline font-bold text-brand underline">تصفّح المنتجات</Link>
      </div>
    );
  }

  return (
    <form id="cart-form" onSubmit={send} onFocus={onFocus} onBlur={onBlur} onInvalidCapture={onInvalid} className="grid gap-6 pb-20 lg:grid-cols-[2fr_1fr] md:pb-0">
      <ul className="space-y-3">
        {cart.map((l, i) => (
          <li key={`${l.productId}|${l.size}`} className="flex gap-3 rounded border border-line bg-white p-3">
            <ProductImage src={l.image} alt={l.title} className="h-24 w-20 shrink-0" />
            <div className="flex-1 space-y-1">
              <p className="line-clamp-2 font-bold">{l.title}</p>
              <p className="text-sm text-muted">الرمز: <bdi>{l.code}</bdi>{l.size && ` · المقاس: ${l.size}`}</p>
              <p className="font-bold text-brand">{formatPrice(totals.lineCents[i])}</p>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="إنقاص الكمية" onClick={() => setQty(l.productId, l.size, l.quantity - 1)} className="w-11 rounded border border-line">−</button>
                <span aria-live="polite">{l.quantity}</span>
                <button type="button" aria-label="زيادة الكمية" onClick={() => setQty(l.productId, l.size, l.quantity + 1)} className="w-11 rounded border border-line">+</button>
                <button type="button" onClick={() => remove(l.productId, l.size)} className="ms-auto text-sm text-brand-dark underline">حذف</button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-3 rounded border border-line bg-white p-4">
        <p className="text-sm">{totals.multi ? "تم تخفيض سعر القطع الإضافية" : "أضف قطعة ثانية لتحصل على سعر أقل للقطع الإضافية"}</p>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt>المنتجات</dt><dd>{formatPrice(totals.itemsCents)}</dd></div>
          <div className="flex justify-between"><dt>الشحن (مرة واحدة)</dt><dd>{formatPrice(totals.logisticsCents)}</dd></div>
          <div className="flex justify-between border-t border-line pt-1 text-lg font-bold"><dt>الإجمالي</dt><dd>{formatPrice(totals.totalCents)}</dd></div>
        </dl>
        <label className="block text-sm">الاسم
          <input name="name" required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border border-line p-2" />
        </label>
        <label className="block text-sm">رقم الهاتف
          <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="777 123 456" value={phone} onChange={(e) => setPhone(normalizeDigits(e.target.value))} className="mt-1 w-full rounded border border-line p-2" />
        </label>
        <label className="block text-sm">المدينة
          <select name="city" required value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded border border-line p-2">
            <option value="">اختر مدينتك</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {phase === "error" && <p role="alert" className="text-sm text-brand-dark">تعذّر حفظ الطلب، تحقق من الاتصال وحاول مرة أخرى. لم يُسحب أي مبلغ.</p>}
        {phase === "invalid" && <p role="alert" className="text-sm text-brand-dark">تحقق من الاسم ورقم الهاتف (أرقام فقط، مثل 777123456) ثم أعد المحاولة.</p>}
        {phase === "unavailable" && <p role="alert" className="text-sm text-brand-dark">بعض المنتجات لم تعد متوفرة. احذفها من السلة أو حدّث الصفحة.</p>}
        <button type="submit" disabled={phase === "sending"} className="w-full rounded bg-wa px-6 py-3 font-bold text-white disabled:opacity-60">
          {phase === "sending" ? "جارٍ الحفظ…" : "أرسل الطلب عبر واتساب"}
        </button>
        <p className="text-xs text-muted">السعر النهائي يُحسب عند الإرسال بسعر الصرف اليوم ويُثبَّت في طلبك.</p>
      </div>

      <CartSendBar formId="cart-form" totalCents={totals.totalCents} sending={phase === "sending"} />
    </form>
  );
}
