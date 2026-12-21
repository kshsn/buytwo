import { CartView } from "@/components/cart-view";

export const metadata = { title: "السلة — gatehub" };

export default function CartPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">السلة</h1>
      <CartView />
    </div>
  );
}
