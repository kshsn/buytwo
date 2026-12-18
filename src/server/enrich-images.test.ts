import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { enrichImages } from "./enrich-images";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const gallery = (...ids: string[]) => ids.map((i) => `"hiRes":"https://m.media-amazon.com/images/I/${i}._AC_SL1248_.jpg"`).join(",");

beforeAll(async () => {
  ctx = await createTestDb();
  const mk = (sourceId: string, images: string[] = ["/images/thumb.webp"]) =>
    upsertProduct(ctx.db, { source: "amazon", sourceId, title: `منتج ${sourceId}`, category: "women", priceEgp: 500, images });
  await mk("GOOD");
  await mk("SMALL");
  await mk("DOWN");
  await mk("DONE", ["/images/hq-" + "a".repeat(32) + ".webp"]);
});
afterAll(async () => {
  await ctx.close();
});

const deps = {
  getDetail: async (asin: string) => {
    if (asin === "DOWN") return { loaded: false, html: "" };
    if (asin === "SMALL") return { loaded: true, html: gallery("tiny") };
    return { loaded: true, html: gallery("one", "two", "three") };
  },
  storeHq: async (url: string) => (url.includes("tiny") ? null : `/images/hq-${url.split("/I/")[1].split(".")[0].padEnd(32, "0")}.webp`),
};

describe("enrichImages", () => {
  it("replaces the thumbnail with every angle, hides low quality, leaves unreachable pages alone", async () => {
    const r = await enrichImages(ctx.db, deps);
    expect(r).toMatchObject({ enriched: 1, hidden: 1, failed: 1, skipped: 1, aborted: false });
  });
  it("stores all angles for the good product", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "GOOD" } });
    expect(p.images).toHaveLength(3);
  });
  it("hides a product whose only images are too small", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "SMALL" } });
    expect(p.visible).toBe(false);
  });
  it("keeps a product visible when its page did not load", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "DOWN" } });
    expect([p.visible, p.images[0]]).toEqual([true, "/images/thumb.webp"]);
  });
  it("does not fetch products that already have high-quality images", async () => {
    const asked: string[] = [];
    await enrichImages(ctx.db, { ...deps, getDetail: async (a) => (asked.push(a), deps.getDetail(a)) });
    expect(asked).not.toContain("DONE");
  });
});
