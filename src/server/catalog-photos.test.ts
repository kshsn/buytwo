import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  ctx = await createTestDb();
});
afterAll(async () => {
  await ctx.close();
});

const base = { source: "s", category: "women", title: "فستان" };

describe("upsertProduct keeps sharp photos and the discount", () => {
  it("does not replace sharp (hq) photos with the importer's thumbnail", async () => {
    await upsertProduct(ctx.db, { ...base, sourceId: "K1", priceEgp: 500, images: ["/images/hq-" + "a".repeat(32) + ".webp"] });
    const again = await upsertProduct(ctx.db, { ...base, sourceId: "K1", priceEgp: 500, images: ["/images/thumb.webp"] });
    expect(again.images[0]).toMatch(/^\/images\/hq-/);
  });
  it("replaces a normal thumbnail as before", async () => {
    await upsertProduct(ctx.db, { ...base, sourceId: "K2", priceEgp: 500, images: ["/images/old.webp"] });
    const again = await upsertProduct(ctx.db, { ...base, sourceId: "K2", priceEgp: 500, images: ["/images/new.webp"] });
    expect(again.images).toEqual(["/images/new.webp"]);
  });
  it("recomputes the discount when the price changes", async () => {
    const p = await upsertProduct(ctx.db, { ...base, sourceId: "K3", priceEgp: 800 });
    await ctx.db.product.update({ where: { id: p.id }, data: { listPriceEgp: 1000, discountPct: 20 } });
    const again = await upsertProduct(ctx.db, { ...base, sourceId: "K3", priceEgp: 500 });
    expect(again.discountPct).toBe(50);
  });
  it("leaves the discount empty for a product with no old price", async () => {
    const p = await upsertProduct(ctx.db, { ...base, sourceId: "K4", priceEgp: 800 });
    expect(p.discountPct).toBeNull();
  });
});
