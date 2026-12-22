import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { formatPrice } from "@/lib/money";
import { loadConfig } from "@/lib/config";
import { getAdminId } from "@/server/admin-session";
import { listOrders } from "@/server/admin-orders";
import { getAdminStatus } from "@/server/admin-status";
import { getDb } from "@/server/db";

export const metadata = { title: "لوحة المشرف — gatehub", robots: { index: false } };

interface Props {
  searchParams: Promise<{ q?: string; overdue?: string }>;
}

const LABELS: Record<string, string> = { new: "جديد", slip_received: "وصل السند", verified: "تم التحقق", bought: "تم الشراء", shipped: "تم الشحن" };

async function AdminContent({ searchParams }: Props) {
  await connection();
  const adminId = await getAdminId();
  if (!adminId) redirect("/admin/login");
  const sp = await searchParams;
  const db = getDb();
  const [orders, status] = await Promise.all([
    listOrders(db, adminId, { q: sp.q, overdueOnly: sp.overdue === "1" }),
    getAdminStatus(db, adminId, loadConfig().ENABLED_SOURCES.split(",").map((s) => s.trim()).filter(Boolean)),
  ]);

  return (
    <div className="space-y-6">
      <section aria-labelledby="st" className="rounded border border-line bg-white p-4 text-sm">
        <h2 id="st" className="mb-2 font-bold">الأسعار والاستيراد</h2>
        {status?.rate ? (
          <p>سعر الصرف: {status.rate.egpPerUsd} جنيه للدولار ({status.rate.date}){status.rate.fromYesterday && <strong className="text-brand-dark"> — تحذير: السعر من يوم سابق</strong>}</p>
        ) : <p>لا يوجد سعر صرف بعد.</p>}
        <p>آخر تحديث: {status?.lastRefreshAt ? status.lastRefreshAt.toLocaleString("ar") : "لم يتم بعد"}{status?.refreshOverdue && <strong className="text-brand-dark"> — متأخر</strong>}</p>
        <ul className="mt-2 space-y-1">
          {status?.sources.map((s) => (
            <li key={s.source}>{s.source}: {s.lastRunAt ? `${s.status} · ${s.imported} منتج` : "لا توجد عمليات بعد"}{s.stale && <strong className="text-brand-dark"> — قديم</strong>}{s.error && <span className="text-muted"> — {s.error}</span>}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="od">
        <h2 id="od" className="mb-2 text-xl font-bold">الطلبات</h2>
        <form className="mb-3 flex gap-2" role="search">
          <input name="q" defaultValue={sp.q ?? ""} aria-label="بحث برقم الطلب أو المدينة" placeholder="رقم الطلب أو المدينة" className="flex-1 rounded border border-line p-2" />
          <button className="rounded bg-brand px-4 font-bold text-white">بحث</button>
          <Link href="/admin/orders/new" className="inline-flex items-center rounded border border-line px-3">طلب لعميل</Link>
          <Link href="/admin/funnel" className="inline-flex items-center rounded border border-line px-3">مسار الزوّار</Link>
          <Link href={sp.overdue === "1" ? "/admin" : "/admin?overdue=1"} className="inline-flex items-center rounded border border-line px-3">{sp.overdue === "1" ? "كل الطلبات" : "المتأخرة فقط"}</Link>
        </form>
        {orders.ok && orders.orders.length === 0 && <p className="text-muted">لا توجد طلبات.</p>}
        <ul className="space-y-2">
          {orders.ok && orders.orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-white p-3">
                <span className="font-bold">GH-{String(o.number).padStart(5, "0")}</span>
                <span>{o.city}</span>
                <span>{formatPrice(o.totalCents)}</span>
                <span>{LABELS[o.status] ?? o.status}</span>
                <span className="text-sm text-muted">{o.ad ?? "زيارة مباشرة"}</span>
                {o.overdue && <span className="font-bold text-brand-dark">متأخر</span>}
                {o.returnRequested && <span>طلب إرجاع</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function AdminPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
      <AdminContent {...props} />
    </Suspense>
  );
}
