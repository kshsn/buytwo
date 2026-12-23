import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { getCategory } from "@/lib/categories";
import { discountPercent } from "@/lib/discount";
import { upsertProduct } from "./catalog";

// Products from a shop we buy from by hand (not an importer): the owner sends a list and the
// photos the shop allowed us to use. Prices are the shop's price in EGP and get the same
// margin and Saudi-riyal display as every other product.
export const MANUAL_SOURCE = "devoria";
const MAX_BYTES = 15 * 1024 * 1024;

export const manualProductInput = z.object({
  code: z.string().trim().min(1),
  title: z.string().trim().min(1),
  category: z.string().refine((s) => !!getCategory(s), "unknown category"),
  sizes: z.array(z.string().trim().min(1)).default([]),
  priceEgp: z.number().positive(),
  listPriceEgp: z.number().positive().optional(), // the crossed-out price, if the shop shows one
  images: z.array(z.string().min(1)).min(1), // local photo files
});
export type ManualProductInput = z.input<typeof manualProductInput>;

// Copies one local photo to our image folder as webp, named by its content so the same photo is stored once.
export async function storeLocalImage(file: string, dir: string): Promise<string> {
  const input = await readFile(file);
  if (input.length > MAX_BYTES) throw new Error(`photo too large: ${path.basename(file)}`);
  const name = `hq-${createHash("sha256").update(input).digest("hex").slice(0, 32)}.webp`;
  const output = await sharp(input, { limitInputPixels: 40_000_000 })
    .rotate() // follow the phone's orientation tag
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 88 })
    .toBuffer();
  await mkdir(dir, { recursive: true });
  const target = path.join(dir, name);
  const tmp = `${target}.${process.pid}.tmp`;
  try {
    await writeFile(tmp, output);
    await rename(tmp, target); // no partial file ever appears at target
  } finally {
    await rm(tmp, { force: true });
  }
  return `/images/${name}`;
}

export async function addManualProducts(db: PrismaClient, items: ManualProductInput[], imageDir: string) {
  const parsed = items.map((i) => manualProductInput.parse(i)); // refuse the whole batch if one row is wrong
  const saved: { id: string; code: string; title: string }[] = [];
  for (const item of parsed) {
    const images = await Promise.all(item.images.map((f) => storeLocalImage(f, imageDir)));
    const p = await upsertProduct(db, {
      source: MANUAL_SOURCE, sourceId: item.code, title: item.title, category: item.category,
      images, sizes: item.sizes, priceEgp: item.priceEgp, stock: 10,
    });
    await db.product.update({
      where: { id: p.id },
      data: {
        images, // upsert keeps older hq photos, so set the photos the owner just sent
        listPriceEgp: item.listPriceEgp ?? null,
        discountPct: discountPercent(item.listPriceEgp, item.priceEgp),
      },
    });
    saved.push({ id: p.id, code: item.code, title: item.title });
  }
  return saved;
}
