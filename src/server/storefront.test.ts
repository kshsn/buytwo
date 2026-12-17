import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setVisibility, upsertProduct } from "./catalog";
import { getProductPage, listProducts } from "./storefront";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let hiddenId: string;
let firstId: string;

beforeAll(async () => {
  ctx = await createTestDb();
  const mk = (id: string, over = {}) =>
    upsertProduct(ctx.db, {
      source: "s",
      sourceId: id,
      title: `فستان ${id}`,
      category: "women",
      priceEgp: 1000,
      images: ["/images/a.webp"],
      ...over,
    });
  firstId = (await mk("1")).id;
  hiddenId = (await mk("2")).id;
  await mk("3", { category: "kids", sizes: ["2-4y"], title: "طقم بناتي" });
  await mk("4", { category: "kids", sizes: ["0-3m"], title: "أفرول رضع" });
  await setVisibility(ctx.db, hiddenId, false);
});
afterAll(async () => {
  await ctx.close();
});

describe("storefront data", () => {
  it("returns nothing and flags noRate until a rate exists", async () => {
    const r = await listProducts(ctx.db, {});
    expect(r.noRate).toBe(true);
    expect(r.items).toEqual([]);
    await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  });
  it("lists visible products with USD price (x1.8) and hides hidden ones", async () => {
    const r = await listProducts(ctx.db, { category: "women" });
    expect(r.items.map((i) => i.id)).toEqual([firstId]);
    expect(r.items[0].priceCents).toBe(3600);
  });
  it("filters kids by age range, several ranges match any", async () => {
    expect((await listProducts(ctx.db, { category: "kids", ages: ["2-4y"] })).items).toHaveLength(1);
    expect((await listProducts(ctx.db, { category: "kids", ages: ["2-4y", "0-3m"] })).items).toHaveLength(2);
    expect((await listProducts(ctx.db, { category: "kids", ages: ["9-14y"] })).items).toHaveLength(0);
  });
  it("searches Arabic titles and never returns hidden matches", async () => {
    expect((await listProducts(ctx.db, { q: "أفرول" })).items).toHaveLength(1);
    expect((await listProducts(ctx.db, { q: "فستان 2" })).items).toHaveLength(0);
    expect((await listProducts(ctx.db, { q: "%" })).items).toHaveLength(0);
  });
  it("product page: priced single and multi, null when hidden or unknown", async () => {
    const p = await getProductPage(ctx.db, firstId);
    expect(p).toMatchObject({ singleCents: 3600, multiCents: 2400, code: "1" });
    expect(await getProductPage(ctx.db, hiddenId)).toBeNull();
    expect(await getProductPage(ctx.db, "nope")).toBeNull();
  });
});
