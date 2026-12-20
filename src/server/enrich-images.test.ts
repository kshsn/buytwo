import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { upsertProduct } from "./catalog";
import { enrichImages } from "./enrich-images";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const gallery = (...ids: string[]) => ids.map((i) => `"hiRes":"https://m.media-amazon.com/images/I/${i}._AC_SL1248_.jpg"`).join(",");
const facts = `<span id="acrPopover" title="4.5 من 5 نجوم"></span><span id="acrCustomerReviewText">(120)</span><span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen"><span dir="rtl">جنيه</span>1,000.00</span><span aria-hidden="true">1,000.00</span></span>`;

beforeAll(async () => {
  ctx = await createTestDb();
  const mk = (sourceId: string, images: string[] = ["/images/thumb.webp"]) =>
    upsertProduct(ctx.db, { source: "amazon", sourceId, title: `منتج ${sourceId}`, category: "women", priceEgp: 500, images });
  await mk("GOOD");
  await mk("ONE");
  await mk("SMALL");
  await mk("DOWN");
  const done = await mk("DONE");
  await ctx.db.product.update({ where: { id: done.id }, data: { enrichedAt: new Date() } });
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
    if (asin === "ONE") return { loaded: true, html: gallery("front", "chartA", "chartB") };
    return { loaded: true, html: facts + gallery("front", "chartX", "side", "back") };
  },
  storeHq: async (url: string) => (url.includes("tiny") ? null : `/images/hq-${url.split("/I/")[1].split(".")[0].padEnd(32, "0")}.webp`),
  isClean: async (path: string) => !path.includes("chart"),
};

describe("enrichImages", () => {
  it("summarises the run", async () => {
    const r = await enrichImages(ctx.db, deps);
    expect(r).toMatchObject({ enriched: 1, revived: 1, hidden: 2, failed: 1, skipped: 2, aborted: false });
  });
  it("keeps only the clean angles, in order, and drops charts", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "GOOD" } });
    expect(p.images.map((i) => i.includes("chart"))).toEqual([false, false, false]);
    expect(p.images).toHaveLength(3);
  });
  it("saves rating, reviews, old price and the discount", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "GOOD" } });
    expect([Number(p.rating), p.reviewCount, Number(p.listPriceEgp), p.discountPct]).toEqual([4.5, 120, 1000, 50]);
  });
  it("marks the product as done so it is not fetched again", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "GOOD" } });
    expect(p.enrichedAt).not.toBeNull();
  });
  it("hides a product with fewer than two clean angles", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "ONE" } });
    expect(p.visible).toBe(false);
  });
  it("hides a product whose pictures are too small", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "SMALL" } });
    expect(p.visible).toBe(false);
  });
  it("keeps a product visible when its page did not load", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "DOWN" } });
    expect([p.visible, p.images[0], p.enrichedAt]).toEqual([true, "/images/thumb.webp", null]);
  });
  it("shows a product again that was hidden only for lack of a sharp image", async () => {
    const p = await ctx.db.product.findFirstOrThrow({ where: { sourceId: "REVIVE" } });
    expect([p.visible, p.images.length]).toEqual([true, 3]);
  });
  it("never fetches a product hidden for another reason", () => {
    expect(asked).not.toContain("BLOCKED");
  });
  it("does not fetch a product already done", () => {
    expect(asked).not.toContain("DONE");
  });
});
