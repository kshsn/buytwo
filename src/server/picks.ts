import type { PrismaClient } from "@/generated/prisma/client";
import { defaultRules, unitPriceCents, type PricingRules } from "@/lib/pricing";
import { getLatestRate } from "./rates";
import type { Card } from "./storefront";

export const PICKS_MIN_RATING = 4.3; // well rated ...
export const PICKS_MIN_REVIEWS = 25; // ... by enough buyers
export const PICKS_PER_CATEGORY = 2; // so the page is not all one kind of product
export const PICKS_TOTAL = 24;

export type Picks = { items: Card[]; noRate: boolean };

// A short, mixed shelf to send to a customer in chat. There is no sales history yet, so this
// ranks by reviews on the source shop (most reviewed first), at most 2 per category.
export async function listPicks(db: PrismaClient, rules: PricingRules = defaultRules): Promise<Picks> {
  const rate = await getLatestRate(db);
  if (!rate) return { items: [], noRate: true };

  const rows = await db.product.findMany({
    where: { visible: true, images: { isEmpty: false }, rating: { gte: PICKS_MIN_RATING }, reviewCount: { gte: PICKS_MIN_REVIEWS } },
    orderBy: [{ reviewCount: "desc" }, { rating: "desc" }, { id: "asc" }],
    take: 400,
  });

  const perCategory = new Map<string, number>();
  const items: Card[] = [];
  for (const p of rows) {
    if (items.length >= PICKS_TOTAL) break;
    const used = perCategory.get(p.category) ?? 0;
    if (used >= PICKS_PER_CATEGORY) continue;
    const priceCents = unitPriceCents(Number(p.priceEgp), rate.egpPerUsd, rules.singleMargin);
    if (priceCents === null) continue;
    perCategory.set(p.category, used + 1);
    items.push({ id: p.id, title: p.title, image: p.images[0] ?? null, hoverImage: p.images[1] ?? null, priceCents });
  }
  return { items, noRate: false };
}
