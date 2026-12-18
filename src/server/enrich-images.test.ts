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
  const wrong = await mk("REVIVE");
  const bad = await mk("BLOCKED");
  await ctx.db.product.update({ where: { id: wrong.id }, data: { visible: false } });
  await ctx.db.product.update({ where: { id: bad.id }, data: { visible: false, title: "منتج ممنوع" } });
});
afterAll(async () => {
  await ctx.close();
});

const asked: string[] = [];
const deps = {
  blocked: ["ممنوع"],
  getDetail: async (asin: string) => {
    asked.push(asin);
    if (asin === "DOWN") return { loaded: false, html: "" };
    if (asin === "SMALL") return { loaded: true, html: gallery("tiny") };
    return { loaded: true, html: gallery("one", "two", "three") };
  },
  storeHq: async (url: string) => (url.includes("tiny") ? null : `/images/hq-${url.split("/I/")[1].split(".")[0].padEnd(32, "0")}.webp`),
};

describe("enrichImages", () => {
  it("replaces the thumbnail with every angle, hides low quality, leaves unreachable pages alone", async () => {
    const r = await enrichImages(ctx.db, deps);
    expect(r).toMatchObject({ enriched: 1, revived: 1, hidden: 1, failed: 1, skipped: 2, aborted: false });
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
  it("shows a product again that was hidden only for lack of a sharp image", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "REVIVE" } });
    expect([p.visible, p.images.length]).toEqual([true, 3]);
  });
  it("never revives or even fetches a product hidden for another reason", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "BLOCKED" } });
    expect([p.visible, asked.includes("BLOCKED")]).toEqual([false, false]);
  });
  it("does not fetch products that already have high-quality images", () => {
    expect(asked).not.toContain("DONE");
  });
});
