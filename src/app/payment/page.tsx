import { Suspense } from "react";
import { connection } from "next/server";
import { CopyButton } from "@/components/copy-button";
import { ProductImage } from "@/components/product-image";
import { ReturnPolicy } from "@/components/return-policy";

export const metadata = { title: "الدفع — gatehub" };

async function PaymentContent() {
  await connection();
  const wallet = (process.env.WALLET_NUMBER ?? "").trim();
  const qr = (process.env.PAYMENT_QR_URL ?? "").trim();

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">الدفع عبر المحفظة</h1>

      <section className="rounded border border-line bg-white p-5">
        <h2 className="mb-2 font-bold">رقم المحفظة</h2>
        {wallet ? (
          <div className="flex flex-wrap items-center gap-3">
            <bdi className="text-2xl font-extrabold tracking-wide" dir="ltr">{wallet}</bdi>
            <CopyButton value={wallet} />
          </div>
        ) : (
          <p className="text-muted">تواصل معنا عبر واتساب وسنرسل لك رقم المحفظة.</p>
        )}
      </section>

      {qr && (
        <section className="rounded border border-line bg-white p-5 text-center">
          <h2 className="mb-2 font-bold">أو امسح الرمز</h2>
          <ProductImage src={qr} alt="رمز الدفع" className="mx-auto h-56 w-56" />
        </section>
      )}

      <ol className="list-decimal space-y-1 rounded bg-brand-tint p-4 ps-8 text-sm">
        <li>حوّل المبلغ الظاهر في طلبك إلى المحفظة.</li>
        <li>أرسل صورة السند على واتساب مع رقم الطلب.</li>
        <li>نتأكد من وصول المبلغ ثم نشتري منتجاتك ونشحنها خلال أسبوع.</li>
      </ol>
      <div className="text-sm text-muted"><ReturnPolicy /></div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
      <PaymentContent />
    </Suspense>
  );
}
