import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Importer, RawProduct } from "./importer";
import { cairoDate, getLatestRate, makeHttpRateProvider, refreshRate } from "./rates";
import { runMorningRefresh } from "./refresh";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => { ctx = await createTestDb(); });
afterAll(async () => { await ctx.close(); });

const alertFn = () => vi.fn(async (_s: string, _b: string) => { void _s; void _b; });
const item = (id: string, price = 500): RawProduct => ({ sourceId: id, title: "فستان", category: "women", images: ["u"], sizes: [], priceEgp: price, stock: 1 });
const imp = (source: string, items: () => Promise<RawProduct[]>): Importer => ({ source, fetchProducts: items });
const base = (a = alertFn()) => ({ alert: a, storeImage: async (u: string) => `/images/${u}.webp`, blocked: [] as string[] });

describe("rates", () => {
  it("stores today's rate once per day", async () => {
    const now = new Date("2026-12-18T04:00:00Z");
    await refreshRate(ctx.db, async () => 50, alertFn(), now);
    await refreshRate(ctx.db, async () => 51, alertFn(), now);
    expect(await ctx.db.fxRate.count({ where: { date: cairoDate(now) } })).toBe(1);
    expect((await getLatestRate(ctx.db))?.egpPerUsd).toBe(51);
  });
  it("keeps yesterday's rate and alerts when the fetch fails or is non-numeric", async () => {
    const a = alertFn();
    const next = new Date("2026-12-19T04:00:00Z");
    expect((await refreshRate(ctx.db, async () => { throw new Error("down"); }, a, next)).ok).toBe(false);
    expect((await refreshRate(ctx.db, async () => NaN, a, next)).ok).toBe(false);
    expect(a).toHaveBeenCalledTimes(2);
    expect((await getLatestRate(ctx.db))?.date).toBe("2026-12-18");
  });
  it("rejects a rate that jumps more than 25% and keeps the last one", async () => {
    const a = alertFn();
    const r = await refreshRate(ctx.db, async () => 5, a, new Date("2026-12-19T05:00:00Z"));
    expect(r.ok).toBe(false);
    expect(a).toHaveBeenCalledTimes(1);
    expect((await getLatestRate(ctx.db))?.egpPerUsd).toBe(51);
  });
  it("http provider reads EGP from the feed and rejects bad status", async () => {
    const ok = makeHttpRateProvider("http://x", async () => new Response(JSON.stringify({ rates: { EGP: 49.5 } })));
    expect(await ok()).toBe(49.5);
    const bad = makeHttpRateProvider("http://x", async () => new Response("", { status: 500 }));
    await expect(bad()).rejects.toThrow(/500/);
    const empty = makeHttpRateProvider("http://x", async () => new Response("{}"));
    expect(Number.isNaN(await empty())).toBe(true);
  });
});

describe("morning refresh", () => {
  it("fetches the rate first, refreshes prices, writes history once", async () => {
    const order: string[] = [];
    const deps = { ...base(), provider: async () => { order.push("rate"); return 50; },
      importers: [imp("m1", async () => { order.push("import"); return [item("1", 500)]; })], now: () => new Date("2026-12-20T04:00:00Z") };
    await runMorningRefresh(ctx.db, deps);
    expect(order).toEqual(["rate", "import"]);
    const again = { ...deps, importers: [imp("m1", async () => [item("1", 600)])] };
    await runMorningRefresh(ctx.db, again);
    await runMorningRefresh(ctx.db, again); // same day twice
    expect(await ctx.db.priceHistory.count({ where: { product: { source: "m1" } } })).toBe(1);
  });
  it("hides products that vanished from the source", async () => {
    const mk = (ids: string[]) => ({ ...base(), provider: async () => 50, importers: [imp("m2", async () => ids.map((i) => item(i)))], now: () => new Date("2026-12-21T04:00:00Z") });
    await runMorningRefresh(ctx.db, mk(["a", "b"]));
    await runMorningRefresh(ctx.db, mk(["a"]));
    expect((await ctx.db.product.findFirst({ where: { source: "m2", sourceId: "b" } }))?.visible).toBe(false);
    expect((await ctx.db.product.findFirst({ where: { source: "m2", sourceId: "a" } }))?.visible).toBe(true);
  });
  it("a failing source does not stop the others", async () => {
    const r = await runMorningRefresh(ctx.db, { ...base(), provider: async () => 50,
      importers: [imp("bad", async () => { throw new Error("x"); }), imp("good", async () => [item("1")])], now: () => new Date("2026-12-22T04:00:00Z") });
    expect(r.imports.bad.status).toBe("failed");
    expect(r.imports.good.status).toBe("ok");
  });
});
