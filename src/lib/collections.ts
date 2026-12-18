// Data-driven shelves: not categories, they pick products by discount or rating.
export type CollectionSlug = "offers" | "deals" | "top-rated";
export type Collection = { slug: CollectionSlug; name: string; blurb: string };

export const MIN_OFFER_PCT = 15; // "عروض": at least this much off the shop's old price
export const MIN_DEAL_PCT = 35; // "صفقات": a big discount
export const MIN_TOP_RATING = 4.3; // "الأعلى تقييمًا": rating ...
export const MIN_TOP_REVIEWS = 25; // ... from at least this many reviews

export const COLLECTIONS: Collection[] = [
  { slug: "offers", name: "عروض", blurb: `خصم ${MIN_OFFER_PCT}% أو أكثر على سعر المتجر الأصلي` },
  { slug: "deals", name: "صفقات", blurb: `أكبر الخصومات: ${MIN_DEAL_PCT}% أو أكثر` },
  { slug: "top-rated", name: "الأعلى تقييمًا", blurb: `تقييم ${MIN_TOP_RATING} نجوم فأكثر من ${MIN_TOP_REVIEWS} مراجعة أو أكثر` },
];

export const getCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

// Prisma filter for a collection
export function collectionWhere(slug: CollectionSlug) {
  if (slug === "offers") return { discountPct: { gte: MIN_OFFER_PCT } };
  if (slug === "deals") return { discountPct: { gte: MIN_DEAL_PCT } };
  return { rating: { gte: MIN_TOP_RATING }, reviewCount: { gte: MIN_TOP_REVIEWS } };
}
