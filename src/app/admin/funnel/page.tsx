import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { FunnelTable } from "@/components/funnel-table";
import { getAdminId } from "@/server/admin-session";
import { getDb } from "@/server/db";
import { funnelReport } from "@/server/track";

export const metadata = { title: "مسار الزوّار — gatehub", robots: { index: false } };

interface Props {
  searchParams: Promise<{ days?: string }>;
}

const FIELD_LABELS: Record<string, string> = { name: "الاسم", phone: "رقم الهاتف", city: "المدينة" };
const ERROR_LABELS: Record<string, string> = { invalid: "بيانات غير صالحة", unavailable: "منتج غير متوفر", server: "خطأ في الخادم", network: "انقطاع الاتصال" };

async function FunnelContent({ searchParams }: Props) {
  await connection();
  const adminId = await getAdminId();
  if (!adminId) redirect("/admin/login");
  const sp = await searchParams;
  const days = [1, 7, 30].includes(Number(sp.days)) ? Number(sp.days) : 7;
  const report = await funnelReport(getDb(), adminId, days);
  if (!report.ok) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">مسار الزوّار حسب الإعلان</h1>
        <nav aria-label="الفترة" className="flex gap-2 text-sm">
          {[1, 7, 30].map((d) => (
            <Link key={d} href={`/admin/funnel?days=${d}`} aria-current={d === days ? "page" : undefined} className={`rounded border px-3 py-1 ${d === days ? "border-brand font-bold" : "border-line"}`}>
              {d === 1 ? "آخر يوم" : `آخر ${d} أيام`}
            </Link>
          ))}
          <Link href="/admin" className="rounded border border-line px-3 py-1">الطلبات</Link>
        </nav>
      </div>

      <FunnelTable rows={report.rows} />

      <section aria-labelledby="form" className="rounded border border-line bg-white p-4 text-sm">
        <h2 id="form" className="mb-2 font-bold">داخل نموذج الطلب</h2>
        <p>ملؤوا الحقل: {Object.entries(FIELD_LABELS).map(([k, l]) => `${l} ${report.fields[k as keyof typeof report.fields]}`).join(" · ")}</p>
        <p>منعهم النموذج عند الإرسال: {Object.keys(report.blocked).length === 0 ? "لا أحد" : Object.entries(report.blocked).map(([k, n]) => `${FIELD_LABELS[k] ?? k} ${n}`).join(" · ")}</p>
        <p>أخطاء بعد الإرسال: {Object.keys(report.errors).length === 0 ? "لا أحد" : Object.entries(report.errors).map(([k, n]) => `${ERROR_LABELS[k] ?? k} ${n}`).join(" · ")}</p>
      </section>
      <p className="text-xs text-muted">كل رقم هو عدد الزوّار الفريدين (جهاز واحد = زائر واحد). لا تُحفظ أي أسماء أو أرقام هواتف، فقط الخطوة التي حدثت.</p>
    </div>
  );
}

export default function FunnelPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
      <FunnelContent {...props} />
    </Suspense>
  );
}
