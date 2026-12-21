import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { OrderActions } from "@/components/order-actions";
import { formatPrice } from "@/lib/money";
import { orderRef } from "@/lib/order-message";
import { STATUSES } from "@/server/admin-orders";
import { getAdminId } from "@/server/admin-session";
import { getOrderDetail } from "@/server/admin-orders";
import { getDb } from "@/server/db";

export const metadata = { robots: { index: false } };

interface Props {
  params: Promise<{ id: string }>;
}

const LABELS: Record<string, string> = { new: "جديد", slip_received: "وصل السند", verified: "تم التحقق من الدفع", bought: "تم الشراء", shipped: "تم الشحن" };
const NEXT_LABEL: Record<string, string> = { slip_received: "وصل السند", verified: "تم التحقق من وصول المبلغ", bought: "تم الشراء من المتجر", shipped: "تم الشحن" };

async function Detail({ params }: Props) {
  await connection();
  const adminId = await getAdminId();
  if (!adminId) redirect("/admin/login");
  const { id } = await params;
  const o = await getOrderDetail(getDb(), adminId, id);
  if (!o) notFound();
  const next = STATUSES[STATUSES.indexOf(o.status as (typeof STATUSES)[number]) + 1] ?? null;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="inline text-brand underline">← الطلبات</Link>
      <h1 className="text-2xl font-bold">{orderRef(o.number)} · {LABELS[o.status] ?? o.status}</h1>
      <p className="text-sm">{o.customerName} · <bdi dir="ltr">{o.phone}</bdi> · {o.city}</p>
      <p className="text-sm text-muted">ثُبّتت الأسعار في {o.lockedAt.toLocaleString("ar")} · سعر الصرف {String(o.egpPerUsd)}</p>
      {o.returnRequestedAt && <p className="rounded bg-brand-tint p-2 text-sm">طلب إرجاع بتاريخ {o.returnRequestedAt.toLocaleDateString("ar")} — العميل يدفع أجرة شحن الإرجاع</p>}
      <ul className="space-y-2">
        {o.items.map((i) => (
          <li key={i.id} className="rounded border border-line bg-white p-3 text-sm">
            <p className="font-bold">{i.title}</p>
            <p>الرمز: <bdi>{i.code}</bdi>{i.size && ` · المقاس: ${i.size}`} · الكمية {i.quantity} · {formatPrice(i.lineCents)}</p>
            {i.sourceUrl && <a href={i.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline text-brand underline">رابط المنتج</a>}
          </li>
        ))}
      </ul>
      <p className="font-bold">الشحن {formatPrice(o.logisticsCents)} · الإجمالي {formatPrice(o.totalCents)}</p>
      <OrderActions orderId={o.id} next={next} nextLabel={next ? NEXT_LABEL[next] : null} canReturn={o.status === "shipped" && !o.returnRequestedAt} />
      <ol className="text-sm text-muted">
        {o.events.map((e) => <li key={e.id}>{LABELS[e.status] ?? e.status} — {e.at.toLocaleString("ar")}</li>)}
      </ol>
    </div>
  );
}

export default function OrderPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
      <Detail {...props} />
    </Suspense>
  );
}
