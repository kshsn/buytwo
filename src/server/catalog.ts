import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { discountPercent } from "@/lib/discount";

export const productInput = z.object({
  source: z.string().min(1),
  sourceId: z.string().min(1),
  title: z.string().trim().min(1),
  category: z.string().min(1),
  images: z.array(z.string()).default([]),
  sizes: z.array(z.string()).default([]),
  priceEgp: z.number().positive(),
  stock: z.number().int().min(0).default(0),
  sourceUrl: z.string().optional(),
  visible: z.boolean().optional(), // only used when the product is first created
});
export type ProductInput = z.input<typeof productInput>;

export async function upsertProduct(db: PrismaClient, raw: ProductInput) {
  const data = productInput.parse(raw);
  return db.$transaction(async (tx) => {
    const key = { source_sourceId: { source: data.source, sourceId: data.sourceId } };
    const existing = await tx.product.findUnique({ where: key });
    if (!existing) {
      return tx.product.create({ data });
    }
    // visibility is never touched by importers: a hidden product stays hidden
    const { visible: _ignored, ...rest } = data;
    void _ignored;
    // sharp photos from enrich-images are never replaced by the importer's small thumbnail
    const keepImages = existing.images[0]?.startsWith("/images/hq-") ?? false;
    const { images: _thumbs, ...withoutImages } = rest;
    void _thumbs;
    const discountPct = existing.listPriceEgp ? discountPercent(Number(existing.listPriceEgp), data.priceEgp) : null;
    const updated = await tx.product.update({
      where: key,
      data: { ...(keepImages ? withoutImages : rest), ...(existing.listPriceEgp ? { discountPct } : {}) },
    });
    if (Number(existing.priceEgp) !== data.priceEgp) {
      await tx.priceHistory.create({
        data: { productId: existing.id, oldPrice: existing.priceEgp, newPrice: data.priceEgp },
      });
    }
    return updated;
  });
}

export async function setVisibility(db: PrismaClient, id: string, visible: boolean) {
  if (!id) throw new Error("Product id is required");
  const result = await db.product.updateMany({ where: { id }, data: { visible } });
  if (result.count === 0) throw new Error("Product not found");
}

export function listVisible(db: PrismaClient, category?: string) {
  return db.product.findMany({
    where: { visible: true, ...(category ? { category } : {}) },
    orderBy: { updatedAt: "desc" },
  });
}
