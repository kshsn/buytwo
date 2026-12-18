import { CartLink } from "./cart-link";
import { CategoryBar } from "./category-bar";
import Link from "next/link";
import { CityPicker } from "./city-picker";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40">
      <div className="bg-gradient-to-l from-[#0d0b2e] via-[#1c1757] to-[#0d0b2e] text-white shadow-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
          <Link href="/" className="inline-flex items-center bg-gradient-to-l from-white to-indigo-200 bg-clip-text text-3xl font-extrabold tracking-[0.2em] text-transparent transition-transform hover:scale-105">BUYTWO</Link>
          <form action="/search" className="order-last flex min-w-full flex-1 items-center sm:order-none sm:min-w-[240px]" role="search">
            <input
              name="q"
              type="search"
              placeholder="ابحث في المتجر"
              aria-label="ابحث في المتجر"
              required
              className="w-full rounded-s-full bg-white px-4 text-ink outline-none transition-shadow focus:ring-4 focus:ring-brand/60"
              maxLength={80}
            />
            <button type="submit" className="rounded-e-full bg-brand px-5 font-bold transition-colors hover:bg-brand-dark">بحث</button>
          </form>
          <div className="ms-auto flex items-center text-sm font-semibold">
            <CartLink />
          </div>
        </div>
        <CategoryBar />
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
