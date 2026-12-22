import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AdminOrderForm } from "@/components/admin-order-form";
import { getAdminId } from "@/server/admin-session";

export const metadata = { title: "طلب جديد لعميل — gatehub", robots: { index: false } };

async function Content() {
  await connection();
  if (!(await getAdminId())) redirect("/admin/login");
  return (
    <div className="space-y-4">
      <Link href="/admin" className="inline text-brand underline">← الطلبات</Link>
      <h1 className="text-2xl font-bold">طلب جديد لعميل</h1>
      <p className="text-sm text-muted">اختر المنتجات وأدخل بيانات العميل. الأسعار تُثبَّت الآن بسعر الصرف الحالي، ثم ترسل له الرسالة على واتساب.</p>
      <AdminOrderForm />
    </div>
  );
}

export default function NewAdminOrderPage() {
  return (
    <Suspense fallback={<p>جارٍ التحميل...</p>}>
      <Content />
    </Suspense>
  );
}
