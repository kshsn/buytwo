import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setVisibility, upsertProduct } from "./catalog";
import { getMenu, resetMenuCache } from "./menu";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  ctx = await createTestDb();
  const mk = (id: string, category: string, title: string, images: string[] = ["/images/" + id + ".webp"]) =>
    upsertProduct(ctx.db, { source: "s", sourceId: id, title, category, priceEgp: 500, images });
  await mk("D1", "women", "فستان أحمر للسهرة");
  await mk("A1", "women", "عباية سوداء");
  const hidden = await mk("D2", "women", "حجاب مخفي");
  await setVisibility(ctx.db, hidden.id, false);
  await mk("S1", "shoes", "حذاء رياضي للجري");
});
afterAll(async () => {
  await ctx.close();
});
beforeEach(() => resetMenuCache());

describe("getMenu", () => {
  it("lists only categories that have visible products", async () => {
    expect((await getMenu(ctx.db)).map((c) => c.slug)).toEqual(["women", "shoes"]);
  });
  it("keeps a shortcut only when a product matches it, with that product's photo", async () => {
    const women = (await getMenu(ctx.db)).find((c) => c.slug === "women")!;
    expect(women.subs.find((s) => s.name === "فساتين")?.image).toBe("/images/D1.webp");
    expect(women.subs.map((s) => s.name)).toEqual(["فساتين", "عبايات"]);
  });
  it("ignores hidden products", async () => {
    const women = (await getMenu(ctx.db)).find((c) => c.slug === "women")!;
    expect(women.subs.some((s) => s.name === "حجاب")).toBe(false);
  });
  it("serves the cached menu inside 30 minutes and refreshes after", async () => {
    const t = Date.now();
    const first = await getMenu(ctx.db, t);
    await upsertProduct(ctx.db, { source: "s", sourceId: "B1", title: "شنطة يد", category: "bags", priceEgp: 500, images: ["/images/B1.webp"] });
    expect(await getMenu(ctx.db, t + 60_000)).toBe(first);
    expect((await getMenu(ctx.db, t + 31 * 60_000)).map((c) => c.slug)).toContain("bags");
  });
  it("matches a shortcut by any of its alternative spellings", async () => {
    await upsertProduct(ctx.db, { source: "s", sourceId: "SOCK", title: "شراب قطن نسائي", category: "women", priceEgp: 100, images: ["/images/sock.webp"] });
    const women = (await getMenu(ctx.db)).find((c) => c.slug === "women")!;
    expect(women.subs.find((x) => x.name === "جوارب")?.image).toBe("/images/sock.webp");
  });
});
