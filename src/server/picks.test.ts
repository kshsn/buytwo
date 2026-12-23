import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { listPicks } from "./picks";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const ids: Record<string, string> = {};

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  const mk = async (sourceId: string, category: string, extra: Record<string, unknown>) => {
    const p = await upsertProduct(ctx.db, { source: "s", sourceId, title: `منتج ${sourceId}`, category, priceEgp: 1000, images: ["/images/a.webp"] });
    await ctx.db.product.update({ where: { id: p.id }, data: extra });
    ids[sourceId] = p.id;
  };
  await mk("W1", "women", { rating: 4.6, reviewCount: 500 });
  await mk("W2", "women", { rating: 4.5, reviewCount: 400 });
  await mk("W3", "women", { rating: 4.8, reviewCount: 300 });
  await mk("K1", "kids", { rating: 4.4, reviewCount: 50 });
  await mk("LOWREV", "kids", { rating: 4.9, reviewCount: 5 });
  await mk("LOWRATE", "kids", { rating: 3.9, reviewCount: 900 });
  await mk("HIDDEN", "men", { rating: 4.9, reviewCount: 800, visible: false });
  await mk("UNRATED", "men", {});
});
afterAll(async () => {
  await ctx.close();
});

describe("listPicks", () => {
  it("lists the most reviewed well-rated products first", async () => {
    const { items } = await listPicks(ctx.db);
    expect(items.map((i) => i.id)).toEqual([ids.W1, ids.W2, ids.K1]);
  });
  it("keeps at most two products from one category", async () => {
    const { items } = await listPicks(ctx.db);
    expect(items.filter((i) => [ids.W1, ids.W2, ids.W3].includes(i.id))).toHaveLength(2);
  });
  it("leaves out hidden, unrated, low-rated and barely reviewed products", async () => {
    const got = (await listPicks(ctx.db)).items.map((i) => i.id);
    expect([ids.HIDDEN, ids.UNRATED, ids.LOWRATE, ids.LOWREV].filter((id) => got.includes(id))).toEqual([]);
  });
  it("returns a price in cents for every product", async () => {
    const { items } = await listPicks(ctx.db);
    expect(items.every((i) => i.priceCents > 0)).toBe(true);
  });
});

describe("listPicks without an exchange rate", () => {
  it("says the rate is missing instead of listing products", async () => {
    const empty = await createTestDb();
    try {
      expect(await listPicks(empty.db)).toEqual({ items: [], noRate: true });
    } finally {
      await empty.close();
    }
  });
});
