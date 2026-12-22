import { defaultSizes } from "@/lib/default-sizes";
import { collectionWhere, type CollectionSlug } from "@/lib/collections";
import type { PrismaClient } from "@/generated/prisma/client";
import { loadConfig } from "@/lib/config";
import { defaultRules, unitPriceCents, type PricingRules } from "@/lib/pricing";
import { getLatestRate } from "./rates";

export type Card = { id: string; title: string; image: string | null; hoverImage: string | null; priceCents: number };
export type Listing = { items: Card[]; total: number; page: number; pages: number; noRate: boolean };

export const PAGE_SIZE = 24;

export function rulesFromEnv(env: Record<string, string | undefined> = process.env): PricingRules {
  try {
    const c = loadConfig(env);
    return {
      singleMargin: c.MARGIN_SINGLE,
      multiMargin: c.MARGIN_MULTI,
      multiThreshold: c.MULTI_THRESHOLD,
      logisticsCents: Math.round(c.LOGISTICS_USD * 100),
    };
  } catch {
    return defaultRules;
  }
}

export type ListQuery = { collection?: CollectionSlug; category?: string; ages?: string[]; q?: string; page?: number };

// Visible products only, priced in USD from the latest stored rate.
export async function listProducts(
  db: PrismaClient,
  query: ListQuery,
  rules: PricingRules = defaultRules,
): Promise<Listing> {
  const rate = await getLatestRate(db);
  const page = Math.max(1, Math.floor(query.page ?? 1));
  if (!rate) return { items: [], total: 0, page, pages: 0, noRate: true };

  const where = {
    visible: true,
    ...(query.category ? { category: query.category } : {}),
    ...(query.collection ? collectionWhere(query.collection) : {}),
    ...(query.ages?.length ? { sizes: { hasSome: query.ages } } : {}),
    ...(query.q
      ? { OR: query.q.split("|").map((t) => t.trim()).filter(Boolean).map((t) => ({ title: { contains: t.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const } })) }
      : {}),
  };
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: query.collection === "top-rated" ? [{ rating: "desc" }, { reviewCount: "desc" }, { id: "asc" }] : query.collection ? [{ discountPct: "desc" }, { id: "asc" }] : [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const items: Card[] = [];
  for (const p of rows) {
    const priceCents = unitPriceCents(Number(p.priceEgp), rate.egpPerUsd, rules.singleMargin);
    if (priceCents === null) continue;
    items.push({ id: p.id, title: p.title, image: p.images[0] ?? null, hoverImage: p.images[1] ?? null, priceCents });
  }
  return { items, total, page, pages: Math.ceil(total / PAGE_SIZE), noRate: false };
}

export async function getProductPage(db: PrismaClient, id: string, rules: PricingRules = defaultRules) {
  const rate = await getLatestRate(db);
  const p = await db.product.findFirst({ where: { id, visible: true } });
  if (!p || !rate) return null;
  const single = unitPriceCents(Number(p.priceEgp), rate.egpPerUsd, rules.singleMargin);
  const multi = unitPriceCents(Number(p.priceEgp), rate.egpPerUsd, rules.multiMargin);
  if (single === null || multi === null) return null;
  return {
    id: p.id,
    title: p.title,
    images: p.images,
    sizes: p.sizes.length ? p.sizes : defaultSizes(p.category),
    category: p.category,
    code: p.sourceId,
    singleCents: single,
    multiCents: multi,
    rating: p.rating ? Number(p.rating) : null,
    reviewCount: p.reviewCount,
    discountPct: p.discountPct,
    // the old price in USD: the same margin applied to the shop's old price
    oldSingleCents: p.discountPct ? Math.round((single * 100) / (100 - p.discountPct)) : null,
    bullets: p.bullets,
    specs: Array.isArray(p.specs) ? (p.specs as { label: string; value: string }[]) : [],
  };
}

export type Cover = { slug: string; image: string | null; count: number };

// One photo per category for the round category icons: the newest visible product's first image.
export async function categoryCovers(db: PrismaClient, slugs: string[]): Promise<Cover[]> {
  return Promise.all(
    slugs.map(async (slug) => {
      const where = { visible: true, category: slug };
      const [count, first] = await Promise.all([
        db.product.count({ where }),
        db.product.findFirst({ where: { ...where, NOT: { images: { isEmpty: true } } }, orderBy: [{ updatedAt: "desc" }, { id: "asc" }] }),
      ]);
      return { slug, image: first?.images[0] ?? null, count };
    }),
  );
}

// Other visible products from the same category, for "you may also like" under a product.
// Starts after this product in a stable order and wraps around, so each product shows different neighbours.
export async function relatedProducts(db: PrismaClient, id: string, category: string, rules: PricingRules = defaultRules, take = 8): Promise<Card[]> {
  const rate = await getLatestRate(db);
  if (!rate) return [];
  const base = { visible: true, category, id: { not: id } };
  const after = await db.product.findMany({ where: { ...base, id: { gt: id } }, orderBy: { id: "asc" }, take });
  const rows = after.length >= take ? after : [...after, ...(await db.product.findMany({ where: { ...base, id: { lt: id } }, orderBy: { id: "asc" }, take: take - after.length }))];
  const items: Card[] = [];
  for (const p of rows) {
    const priceCents = unitPriceCents(Number(p.priceEgp), rate.egpPerUsd, rules.singleMargin);
    if (priceCents !== null) items.push({ id: p.id, title: p.title, image: p.images[0] ?? null, hoverImage: p.images[1] ?? null, priceCents });
  }
  return items;
}
