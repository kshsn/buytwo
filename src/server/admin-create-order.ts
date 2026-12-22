import type { PrismaClient } from "@/generated/prisma/client";
import { formatPrice } from "@/lib/money";
import { orderRef } from "@/lib/order-message";
import type { PricingRules } from "@/lib/pricing";
import { createOrder } from "./orders";

export type ProductHit = { id: string; code: string; title: string; category: string; sizes: string[]; priceEgp: number };

// Admin picker: finds visible products by the source code or a word of the title.
export async function searchProductsForAdmin(db: PrismaClient, adminId: string | null, query: string): Promise<ProductHit[] | null> {
  if (!adminId) return null;
  const q = query.trim().slice(0, 60);
  if (q.length < 2) return [];
  const rows = await db.product.findMany({
    where: { visible: true, OR: [{ sourceId: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }] },
    orderBy: { updatedAt: "desc" },
    take: 12,
  });
  return rows.map((p) => ({ id: p.id, code: p.sourceId, title: p.title, category: p.category, sizes: p.sizes, priceEgp: Number(p.priceEgp) }));
}

// Yemeni numbers are often typed without the country code: 7xxxxxxxx or 07xxxxxxxx.
export function customerWhatsappDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (/^7\d{8}$/.test(d)) return `967${d}`;
  if (/^07\d{8}$/.test(d)) return `967${d.slice(1)}`;
  if (d.startsWith("00")) return d.slice(2);
  return d;
}

type Order = Extract<Awaited<ReturnType<typeof createOrder>>, { ok: true }>["order"];

// The message the admin sends to the customer: the order is saved, here is the total, send the slip.
export function buildCustomerMessage(o: Order, returnDays: number): string {
  const lines = o.items.map((i, n) => `${n + 1}) ${i.title}${i.size ? ` — المقاس ${i.size}` : ""} × ${i.quantity} = ${formatPrice(i.lineCents)}`);
  return [
    `مرحبًا ${o.customerName}، تم تسجيل طلبك ${orderRef(o.number)} في gatehub.`,
    "",
    ...lines,
    "",
    `الشحن: ${formatPrice(o.logisticsCents)}`,
    `الإجمالي: ${formatPrice(o.totalCents)}`,
    "",
    "اكتب لنا كلمة «دفع» لنرسل لك طريقة الدفع، ثم أرسل صورة سند التحويل ونبدأ بتجهيز طلبك.",
    `(الإرجاع خلال ${returnDays} أيام وأجرة شحن الإرجاع على العميل)`,
  ].join("\n");
}

export type AdminOrderResult =
  | { ok: true; number: number; ref: string; totalCents: number; whatsapp: string | null; message: string }
  | { ok: false; error: "unauthorized" | "invalid" | "rate_unavailable" | "unavailable"; removed?: string[] };

// Saves an order on behalf of a customer. Prices are locked server-side exactly like a website order.
export async function createOrderForCustomer(
  db: PrismaClient,
  adminId: string | null,
  raw: unknown,
  rules: PricingRules,
  returnDays: number,
): Promise<AdminOrderResult> {
  if (!adminId) return { ok: false, error: "unauthorized" };
  const r = await createOrder(db, raw, rules, null);
  if (!r.ok) return r;
  const message = buildCustomerMessage(r.order, returnDays);
  const digits = customerWhatsappDigits(r.order.phone);
  return {
    ok: true,
    number: r.order.number,
    ref: orderRef(r.order.number),
    totalCents: r.order.totalCents,
    whatsapp: digits.length >= 8 ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null,
    message,
  };
}
