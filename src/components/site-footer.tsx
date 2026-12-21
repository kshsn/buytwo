import { ReturnPolicy } from "./return-policy";

export function SiteFooter() {
  return (
    <footer className="mt-8 bg-gradient-to-l from-[#0d0b2e] via-[#1c1757] to-[#0d0b2e] text-white">
      <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-sm">
        <p className="text-lg font-bold">gatehub</p>
        <p>نشتري لك من مصر ونوصّل إلى اليمن</p>
        <p>الأسعار بالريال السعودي · الشحن 37.50 ر.س للطلب الواحد</p>
        <ReturnPolicy />
      </div>
    </footer>
  );
}
