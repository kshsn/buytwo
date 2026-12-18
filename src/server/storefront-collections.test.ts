import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { getProductPage, listProducts } from "./storefront";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const ids: Record<string, string> = {};

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  const mk = async (sourceId: string, extra: Record<string, unknown>) => {
    const p = await upsertProduct(ctx.db, { source: "s", sourceId, title: `فستان ${sourceId}`, category: "women", priceEgp: 1000, images: ["/images/a.webp"] });
    await ctx.db.product.update({ where: { id: p.id }, data: extra });
    ids[sourceId] = p.id;
  };
  await mk("OFFER", { discountPct: 20, listPriceEgp: 1250 });
  await mk("DEAL", { discountPct: 50, listPriceEgp: 2000, bullets: ["قماش ناعم"] });
  await mk("TOP", { rating: 4.6, reviewCount: 80 });
  await mk("FEW", { rating: 4.9, reviewCount: 3 });
  await mk("PLAIN", {});
});
afterAll(async () => {
  await ctx.close();
});

const titles = async (collection: "offers" | "deals" | "top-rated") =>
  (await listProducts(ctx.db, { collection })).items.map((i) => i.id);

describe("collections", () => {
  it("offers lists products 15%+ off, biggest discount first", async () => {
    expect(await titles("offers")).toEqual([ids.DEAL, ids.OFFER]);
  });
  it("deals lists only 35%+ off", async () => {
    expect(await titles("deals")).toEqual([ids.DEAL]);
  });
  it("top rated needs enough reviews", async () => {
    expect(await titles("top-rated")).toEqual([ids.TOP]);
  });
  it("the product page carries rating, old price and description lines", async () => {
    const p = await getProductPage(ctx.db, ids.DEAL);
    expect([p?.discountPct, p?.bullets, (p?.oldSingleCents ?? 0) > (p?.singleCents ?? 0)]).toEqual([50, ["قماش ناعم"], true]);
  });
});
