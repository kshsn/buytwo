import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listVisible, setVisibility, upsertProduct } from "./catalog";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => { ctx = await createTestDb(); });
afterAll(async () => { await ctx.close(); });

const base = {
  source: "noon", sourceId: "N1", title: "فستان", category: "women",
  images: ["a.jpg"], sizes: ["M"], priceEgp: 1000, stock: 5,
};

describe("catalog", () => {
  it("saves and reads back a product", async () => {
    const p = await upsertProduct(ctx.db, base);
    expect(p.title).toBe("فستان");
    expect(p.visible).toBe(true);
  });

  it("does not duplicate the same source id", async () => {
    await upsertProduct(ctx.db, base);
    expect(await ctx.db.product.count({ where: { source: "noon", sourceId: "N1" } })).toBe(1);
  });

  it("writes price history on change, not on identical resubmit", async () => {
    await upsertProduct(ctx.db, base);
    const before = await ctx.db.priceHistory.count();
    await upsertProduct(ctx.db, { ...base, priceEgp: 1200 });
    expect(await ctx.db.priceHistory.count()).toBe(before + 1);
    await upsertProduct(ctx.db, { ...base, priceEgp: 1200 });
    expect(await ctx.db.priceHistory.count()).toBe(before + 1);
  });

  it("rejects empty title and non-positive price", async () => {
    await expect(upsertProduct(ctx.db, { ...base, sourceId: "N2", title: " " })).rejects.toThrow();
    await expect(upsertProduct(ctx.db, { ...base, sourceId: "N3", priceEgp: 0 })).rejects.toThrow();
    expect(await ctx.db.product.count({ where: { sourceId: { in: ["N2", "N3"] } } })).toBe(0);
  });

  it("hide removes from lists, unhide restores, importer keeps it hidden", async () => {
    const p = await upsertProduct(ctx.db, { ...base, sourceId: "H1" });
    await setVisibility(ctx.db, p.id, false);
    await setVisibility(ctx.db, p.id, false); // twice is harmless
    expect((await listVisible(ctx.db)).some((x) => x.id === p.id)).toBe(false);
    await upsertProduct(ctx.db, { ...base, sourceId: "H1", priceEgp: 1500 });
    expect((await listVisible(ctx.db)).some((x) => x.id === p.id)).toBe(false);
    await setVisibility(ctx.db, p.id, true);
    expect((await listVisible(ctx.db)).some((x) => x.id === p.id)).toBe(true);
  });

  it("errors on unknown or empty id", async () => {
    await expect(setVisibility(ctx.db, "", false)).rejects.toThrow();
    await expect(setVisibility(ctx.db, "nope", false)).rejects.toThrow(/not found/);
  });
});
