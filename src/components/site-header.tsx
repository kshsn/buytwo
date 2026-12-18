import { CartLink } from "./cart-link";
import Link from "next/link";
import { CityPicker } from "./city-picker";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40">
      <div className="bg-brand text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/" className="inline-flex items-center text-2xl font-extrabold tracking-wide">buytwo</Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/category/women" className="inline-flex items-center px-1">نساء</Link>
            <Link href="/category/kids" className="inline-flex items-center px-1">أطفال</Link>
            <CartLink />
          </nav>
          <form action="/search" className="flex min-w-[200px] flex-1 items-center" role="search">
            <input
              name="q"
              type="search"
              placeholder="ابحث في المتجر"
              aria-label="ابحث في المتجر"
              required
              className="w-full rounded-s bg-white px-3 text-ink"
              maxLength={80}
            />
            <button type="submit" className="rounded-e bg-brand-dark px-4 font-bold">بحث</button>
          </form>
        </div>
      </div>
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1 text-sm">
          <span>التوصيل إلى اليمن · خلال أسبوع من تأكيد الدفع</span>
          <CityPicker />
        </div>
      </div>
    </header>
  );
}
