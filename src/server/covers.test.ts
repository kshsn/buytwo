import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setVisibility, upsertProduct } from "./catalog";
import { createTestDb } from "./test-db";
import { categoryCovers, listProducts, relatedProducts } from "./storefront";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  const mk = (id: string, category: string, images: string[] = []) =>
    upsertProduct(ctx.db, { source: "s", sourceId: id, title: `منتج ${id}`, category, priceEgp: 500, images });
  await mk("S1", "shoes", ["/images/a.webp"]);
  await mk("S2", "shoes");
  const hidden = await mk("H1", "bags", ["/images/hidden.webp"]);
  await setVisibility(ctx.db, hidden.id, false);
});
afterAll(async () => {
  await ctx.close();
});

describe("categoryCovers", () => {
  it("counts visible products and picks a photo", async () => {
    const [c] = await categoryCovers(ctx.db, ["shoes"]);
    expect(c).toEqual({ slug: "shoes", image: "/images/a.webp", count: 2 });
  });
  it("ignores hidden products", async () => {
    const [c] = await categoryCovers(ctx.db, ["bags"]);
    expect(c).toEqual({ slug: "bags", image: null, count: 0 });
  });
  it("returns a zero count for an empty category", async () => {
    const [c] = await categoryCovers(ctx.db, ["pets"]);
    expect(c.count).toBe(0);
  });
});

describe("listProducts for a new category", () => {
  it("lists only that category", async () => {
    const r = await listProducts(ctx.db, { category: "shoes" });
    expect(r.items).toHaveLength(2);
  });
});

describe("relatedProducts", () => {
  it("returns other products of the same category, never the product itself", async () => {
    const [first] = (await listProducts(ctx.db, { category: "shoes" })).items;
    const r = await relatedProducts(ctx.db, first.id, "shoes");
    expect(r.map((c) => c.id)).not.toContain(first.id);
    expect(r).toHaveLength(1);
  });
  it("returns nothing when the category has no other product", async () => {
    expect(await relatedProducts(ctx.db, "none", "pets")).toEqual([]);
  });
  it("never shows hidden products", async () => {
    const hidden = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "H1" } });
    const r = await relatedProducts(ctx.db, "none", "bags");
    expect(r.map((c) => c.id)).not.toContain(hidden.id);
  });
});

describe("listProducts with alternative words", () => {
  it("matches a title containing any of the words separated by |", async () => {
    await upsertProduct(ctx.db, { source: "s", sourceId: "W1", title: "جوارب قطن", category: "women", priceEgp: 100 });
    await upsertProduct(ctx.db, { source: "s", sourceId: "W2", title: "شراب طويل", category: "women", priceEgp: 100 });
    await upsertProduct(ctx.db, { source: "s", sourceId: "W3", title: "فستان", category: "women", priceEgp: 100 });
    const r = await listProducts(ctx.db, { category: "women", q: "جورب|جوارب|شراب" });
    expect(r.items).toHaveLength(2);
  });
});
