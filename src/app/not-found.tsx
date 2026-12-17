import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded border border-line bg-white p-8 text-center">
      <h1 className="text-2xl font-bold">هذا المنتج غير متوفر</h1>
      <p className="text-muted">ربما نفدت الكمية أو لم تعد الصفحة موجودة. تصفّح بقية المنتجات.</p>
      <div className="flex justify-center gap-3">
        <Link href="/category/women" className="plain flex items-center rounded bg-brand px-4 font-bold text-white">نساء</Link>
        <Link href="/category/kids" className="plain flex items-center rounded bg-kids px-4 font-bold text-white">أطفال</Link>
      </div>
    </div>
  );
}
