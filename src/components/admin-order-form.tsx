"use client";

import { useRef, useState } from "react";
import { CITIES } from "@/lib/cities";
import { formatPrice } from "@/lib/money";

interface Hit {
  id: string;
  code: string;
  title: string;
  category: string;
  sizes: string[];
  priceEgp: number;
}
interface Line {
  product: Hit;
  size: string;
  quantity: number;
}
interface Done {
  ref: string;
  totalCents: number;
  whatsapp: string | null;
  message: string;
}

const ERRORS: Record<string, string> = {
  invalid: "تحقق من الاسم والهاتف والمدينة والمنتجات.",
  unavailable: "أحد المنتجات لم يعد متاحًا أو المقاس غير صحيح.",
  rate_unavailable: "لا يوجد سعر صرف، حدّثه أولاً.",
  unauthorized: "انتهت الجلسة، سجّل الدخول من جديد.",
};

export function AdminOrderForm() {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState<string>(CITIES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const key = useRef(crypto.randomUUID());

  async function search() {
    if (query.trim().length < 2) return;
    setSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/products/search?q=${encodeURIComponent(query.trim())}`);
      const data: { products?: Hit[] } = await res.json().catch(() => ({}));
      if (!res.ok) setError("تعذّر البحث.");
      else setHits(data.products ?? []);
    } catch {
      setError("تعذّر الاتصال.");
    } finally {
      setSearching(false);
    }
  }

  function add(p: Hit) {
    setLines((cur) => [...cur, { product: p, size: p.sizes[0] ?? "", quantity: 1 }]);
  }
  function patch(i: number, change: Partial<Line>) {
    setLines((cur) => cur.map((l, n) => (n === i ? { ...l, ...change } : l)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || lines.length === 0) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: key.current,
          customerName: name,
          phone,
          city,
          items: lines.map((l) => ({ productId: l.product.id, size: l.size, quantity: l.quantity })),
        }),
      });
      const data: (Done & { error?: string }) | { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !("ref" in data)) setError(ERRORS[(data as { error?: string }).error ?? ""] ?? "تعذّر الحفظ، لم يُنشأ شيء.");
      else setDone(data);
    } catch {
      setError("تعذّر الاتصال، لم يُنشأ شيء.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section aria-live="polite" className="space-y-3 rounded border border-line bg-white p-4">
        <h2 className="text-xl font-bold">تم حفظ الطلب {done.ref}</h2>
        <p>الإجمالي: {formatPrice(done.totalCents)}</p>
        <pre className="whitespace-pre-wrap rounded bg-brand-tint p-3 text-sm">{done.message}</pre>
        {done.whatsapp ? (
          <a href={done.whatsapp} target="_blank" rel="noreferrer" className="inline-block rounded bg-brand px-4 py-2 font-bold text-white">إرسال الرسالة للعميل على واتساب</a>
        ) : (
          <p className="text-muted">رقم الهاتف غير صالح لواتساب، انسخ الرسالة وأرسلها يدويًا.</p>
        )}
        <a href="/admin/orders/new" className="mr-3 inline-block underline">طلب جديد</a>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section aria-labelledby="cu" className="space-y-2 rounded border border-line bg-white p-4">
        <h2 id="cu" className="font-bold">بيانات العميل</h2>
        <label className="block text-sm">الاسم
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} className="mt-1 w-full rounded border border-line p-2" />
        </label>
        <label className="block text-sm">رقم الهاتف (واتساب)
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" dir="ltr" className="mt-1 w-full rounded border border-line p-2" />
        </label>
        <label className="block text-sm">المدينة
          <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded border border-line p-2">
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </section>

      <section aria-labelledby="pr" className="space-y-2 rounded border border-line bg-white p-4">
        <h2 id="pr" className="font-bold">المنتجات</h2>
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(); } }}
            aria-label="ابحث بالرمز أو اسم المنتج"
            placeholder="الرمز أو اسم المنتج"
            className="flex-1 rounded border border-line p-2"
          />
          <button type="button" onClick={() => void search()} disabled={searching} className="rounded bg-brand px-4 font-bold text-white">{searching ? "..." : "بحث"}</button>
        </div>
        <ul className="space-y-1">
          {hits.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 rounded border border-line p-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{p.title} <bdi dir="ltr" className="text-muted">({p.code})</bdi></span>
              <button type="button" onClick={() => add(p)} className="rounded border border-line px-3 py-1">إضافة</button>
            </li>
          ))}
        </ul>
        {lines.length > 0 && (
          <ul className="space-y-2 border-t border-line pt-2">
            {lines.map((l, i) => (
              <li key={`${l.product.id}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{l.product.title}</span>
                {l.product.sizes.length > 0 && (
                  <select aria-label="المقاس" value={l.size} onChange={(e) => patch(i, { size: e.target.value })} className="rounded border border-line p-1">
                    {l.product.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                )}
                <input aria-label="الكمية" type="number" min={1} max={10} value={l.quantity} onChange={(e) => patch(i, { quantity: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })} className="w-16 rounded border border-line p-1" />
                <button type="button" onClick={() => setLines((cur) => cur.filter((_, n) => n !== i))} className="text-brand underline">حذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && <p role="alert" className="text-brand-dark">{error}</p>}
      <button disabled={busy || lines.length === 0} className="rounded bg-brand px-6 py-2 font-bold text-white disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "حفظ الطلب"}</button>
    </form>
  );
}
