import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Attribution } from "@/lib/attribution";
import { CITIES } from "@/lib/cities";
import { normalizeDigits } from "@/lib/digits";
import { defaultRules, priceCart, type PricingRules } from "@/lib/pricing";
import { getLatestRate } from "./rates";

export const orderInput = z.object({
  idempotencyKey: z.string().min(8).max(64),
  customerName: z.string().transform((v) => v.replace(/\s+/g, " ").trim()).pipe(z.string().min(2).max(60)),
  phone: z.string().transform(normalizeDigits).pipe(z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,19}$/)),
  city: z.enum(CITIES),
  items: z
    .array(z.object({ productId: z.string().min(1).max(40), size: z.string().max(20).default(""), quantity: z.number().int().min(1).max(10) }))
    .min(1)
    .max(30),
});
export type OrderInput = z.input<typeof orderInput>;

export type CreateResult =
  | { ok: true; created: boolean; order: OrderWithItems }
  | { ok: false; error: "invalid" | "rate_unavailable" | "unavailable"; removed?: string[] };

type OrderWithItems = Awaited<ReturnType<typeof loadOrder>>;

function loadOrder(db: PrismaClient, where: { id?: string; idempotencyKey?: string; number?: number }) {
  return db.order.findFirstOrThrow({ where, include: { items: true } });
}

// Saves the order with prices locked at this moment. The client's prices are
// never used: everything is priced again here from the database and the latest rate.
export async function createOrder(db: PrismaClient, raw: unknown, rules: PricingRules = defaultRules, attribution: Attribution | null = null): Promise<CreateResult> {
  const parsed = orderInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const input = parsed.data;

  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) return { ok: true, created: false, order: await loadOrder(db, { id: existing.id }) };

  const rate = await getLatestRate(db);
  if (!rate) return { ok: false, error: "rate_unavailable" };

  // merge repeated product+size lines
  const merged = new Map<string, { productId: string; size: string; quantity: number }>();
  for (const i of input.items) {
    const k = `${i.productId}|${i.size}`;
    const hit = merged.get(k);
    if (hit) hit.quantity = Math.min(10, hit.quantity + i.quantity);
    else merged.set(k, { ...i });
  }
  const lines = [...merged.values()];

  const products = await db.product.findMany({ where: { id: { in: [...new Set(lines.map((l) => l.productId))] }, visible: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  const removed = lines
    .filter((l) => {
      const p = byId.get(l.productId);
      return !p || (p.sizes.length > 0 ? !p.sizes.includes(l.size) : l.size !== "");
    })
    .map((l) => l.productId);
  if (removed.length) return { ok: false, error: "unavailable", removed: [...new Set(removed)] };

  const priced = priceCart(
    lines.map((l) => ({ priceEgp: Number(byId.get(l.productId)!.priceEgp), quantity: l.quantity })),
    rate.egpPerUsd,
    rules,
  );
  if (!priced) return { ok: false, error: "unavailable", removed: [...new Set(lines.map((l) => l.productId))] };

  try {
    const order = await db.order.create({
      data: {
        idempotencyKey: input.idempotencyKey,
        customerName: input.customerName,
        phone: input.phone,
        city: input.city,
        itemsCents: priced.itemsCents,
        logisticsCents: priced.logisticsCents,
        totalCents: priced.totalCents,
        egpPerUsd: rate.egpPerUsd,
        multiApplied: priced.multiDiscountApplied,
        adSource: attribution?.s ?? null,
        adCampaignId: attribution?.c ?? null,
        adSetId: attribution?.a ?? null,
        adId: attribution?.d ?? null,
        items: {
          create: lines.map((l, n) => {
            const p = byId.get(l.productId)!;
            return {
              productId: p.id, code: p.sourceId, title: p.title, sourceUrl: p.sourceUrl, size: l.size,
              quantity: l.quantity, unitCents: priced.lines[n].unitCents, lineCents: priced.lines[n].lineCents,
            };
          }),
        },
      },
      include: { items: true },
    });
    return { ok: true, created: true, order };
  } catch (e) {
    // two taps at the same moment: the unique key lets only one win, the other gets that order
    const again = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (again) return { ok: true, created: false, order: await loadOrder(db, { id: again.id }) };
    throw e;
  }
}

// Admin action: the item went out of stock, so the order needs a refund or replacement.
// Flagging twice leaves one flag.
export async function flagOutOfStock(db: PrismaClient, adminId: string | null, orderItemId: string) {
  if (!adminId) throw new Error("unauthorized");
  const r = await db.orderItem.updateMany({ where: { id: orderItemId, flag: null }, data: { flag: "refund_or_replace" } });
  return r.count;
}
