import Link from "next/link";
import { CopyButton } from "./copy-button";

interface PayNowBoxProps {
  wallet: string | null;
  orderRef: string | null;
  total: string;
}

// Shown on the "order saved" screen so the customer can pay straight away.
export function PayNowBox({ wallet, orderRef, total }: PayNowBoxProps) {
  return (
    <section className="space-y-2 rounded border border-brand bg-brand-tint p-4 text-start" aria-labelledby="pay-now">
      <h3 id="pay-now" className="font-bold">ادفع الآن لتأكيد طلبك</h3>
      <p className="text-sm">المبلغ: <bdi className="font-extrabold">{total}</bdi>{orderRef && <> · رقم الطلب: <bdi dir="ltr" className="font-extrabold">{orderRef}</bdi></>}</p>
      {wallet ? (
        <div className="flex flex-wrap items-center gap-3">
          <bdi className="text-xl font-extrabold tracking-wide" dir="ltr">{wallet}</bdi>
          <CopyButton value={wallet} />
        </div>
      ) : (
        <p className="text-sm text-muted">سنرسل لك رقم المحفظة على واتساب.</p>
      )}
      <p className="text-sm">بعد التحويل أرسل صورة السند على واتساب مع رقم الطلب، ونشحن خلال أسبوع من تأكيد الدفع.</p>
      <Link href="/payment" className="text-sm font-bold text-brand underline">كل تفاصيل الدفع</Link>
    </section>
  );
}
