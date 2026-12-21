import { formatUsd } from "./money";

export type MessageItem = { title: string; code: string; sourceUrl?: string | null; size: string; quantity: number; unitCents: number; lineCents?: number };

export type MessageOrder = {
  number: number;
  city: string;
  customerName: string;
  totalCents: number;
  logisticsCents: number;
  items: MessageItem[];
};

export const orderRef = (n: number) => `GH-${String(n).padStart(5, "0")}`;

// The one pre-filled WhatsApp message the agent receives.
export function buildOrderMessage(o: MessageOrder, returnDays = 10): string {
  const lines = o.items.map((i, n) =>
    [
      `${n + 1}) ${i.title}`,
      `   الرمز: ${i.code}${i.sourceUrl ? ` — ${i.sourceUrl}` : ""}`,
      `   ${i.size ? `المقاس: ${i.size} · ` : ""}الكمية: ${i.quantity} · المجموع ${formatUsd(i.lineCents ?? i.unitCents * i.quantity)}`,
    ].join("\n"),
  );
  return [
    `طلب جديد ${orderRef(o.number)}`,
    `الاسم: ${o.customerName}`,
    `المدينة: ${o.city}`,
    "",
    ...lines,
    "",
    `الشحن: ${formatUsd(o.logisticsCents)}`,
    `الإجمالي: ${formatUsd(o.totalCents)}`,
    "",
    `سأرسل صورة سند التحويل الآن. (الإرجاع خلال ${returnDays} أيام وأجرة شحن الإرجاع على العميل)`,
  ].join("\n");
}
