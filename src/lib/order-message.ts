import { formatPrice } from "./money";

export type MessageItem = { title: string; code: string; productId?: string | null; size: string; quantity: number; unitCents: number; lineCents?: number };

export type MessageOrder = {
  number: number;
  city: string;
  customerName: string;
  totalCents: number;
  logisticsCents: number;
  items: MessageItem[];
};

export const orderRef = (n: number) => `GH-${String(n).padStart(5, "0")}`;

// The one pre-filled WhatsApp message the agent receives. The customer sends it, so it links
// to our own product page, never to the shop we buy from.
export function buildOrderMessage(o: MessageOrder, returnDays = 10, siteUrl?: string): string {
  const base = siteUrl?.replace(/\/+$/, "");
  const lines = o.items.map((i, n) =>
    [
      `${n + 1}) ${i.title}`,
      `   الرمز: ${i.code}${base && i.productId ? ` — ${base}/product/${i.productId}` : ""}`,
      `   ${i.size ? `المقاس: ${i.size} · ` : ""}الكمية: ${i.quantity} · المجموع ${formatPrice(i.lineCents ?? i.unitCents * i.quantity)}`,
    ].join("\n"),
  );
  return [
    `طلب جديد ${orderRef(o.number)}`,
    `الاسم: ${o.customerName}`,
    `المدينة: ${o.city}`,
    "",
    ...lines,
    "",
    `الشحن: ${formatPrice(o.logisticsCents)}`,
    `الإجمالي: ${formatPrice(o.totalCents)}`,
    "",
    `سأحوّل المبلغ إلى المحفظة وأرسل صورة السند مع رقم الطلب الآن.${base ? `\nطريقة الدفع: ${base}/payment` : ""}`,
    `(الإرجاع خلال ${returnDays} أيام وأجرة شحن الإرجاع على العميل)`,
  ].join("\n");
}
