const STEPS = [
  "اختر منتجاتك وأضفها إلى السلة",
  "اضغط «أرسل الطلب» لتفتح محادثة واتساب",
  "حوّل المبلغ بالمحفظة وأرسل صورة السند",
  "نتأكد من الدفع ونشتري منتجاتك",
  "نشحنها إلى مدينتك خلال أسبوع",
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h2 id="how" className="mb-4 text-xl font-bold">كيف تطلب؟</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-start gap-3 rounded bg-brand-tint p-3 text-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
