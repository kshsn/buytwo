import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { runImport, type Importer, type RawProduct } from "./importer";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => { ctx = await createTestDb(); });
afterAll(async () => { await ctx.close(); });

const item = (id: string, over: Partial<RawProduct> = {}): RawProduct => ({
  sourceId: id, title: "فستان", category: "women", images: ["u"], sizes: ["M"], priceEgp: 500, stock: 3, ...over,
});
const make = (source: string, fn: () => Promise<RawProduct[]>): Importer => ({ source, fetchProducts: fn });
const deps = () => ({ alert: vi.fn(async (_s: string, _b: string) => { void _s; void _b; }), storeImage: async (u: string) => `/images/${u}.webp`, blocked: ["ممنوع"] });

describe("runImport", () => {
  it("imports, publishes good items, hides filtered ones, no duplicates on re-run", async () => {
    const imp = make("t1", async () => [item("1"), item("2", { title: "English only" }), item("3", { priceEgp: null })]);
    const r = await runImport(ctx.db, imp, deps());
    expect(r).toEqual({ status: "ok", imported: 2, skipped: 2 });
    await runImport(ctx.db, imp, deps());
    expect(await ctx.db.product.count({ where: { source: "t1" } })).toBe(2);
    expect((await ctx.db.product.findFirst({ where: { source: "t1", sourceId: "1" } }))?.visible).toBe(true);
    expect((await ctx.db.product.findFirst({ where: { source: "t1", sourceId: "2" } }))?.visible).toBe(false);
  });
  it("empty list changes nothing and alerts", async () => {
    await runImport(ctx.db, make("t2", async () => [item("1")]), deps());
    const d = deps();
    const r = await runImport(ctx.db, make("t2", async () => []), d);
    expect(r.status).toBe("failed");
    expect(d.alert).toHaveBeenCalledTimes(1);
    expect(await ctx.db.product.count({ where: { source: "t2" } })).toBe(1);
  });
  it("network failure keeps last good data, one alert, generic text for empty message", async () => {
    await runImport(ctx.db, make("t3", async () => [item("1")]), deps());
    const d = deps();
    await runImport(ctx.db, make("t3", async () => { throw new Error(""); }), d);
    expect(d.alert).toHaveBeenCalledTimes(1);
    expect(String(d.alert.mock.calls[0][1])).toContain("no error message");
    expect(await ctx.db.product.count({ where: { source: "t3", visible: true } })).toBe(1);
  });
  it("marks the alert repeated after 3 consecutive failures", async () => {
    const fail = make("t4", async () => { throw new Error("blocked"); });
    const d = deps();
    for (let i = 0; i < 3; i++) await runImport(ctx.db, fail, d);
    expect(String(d.alert.mock.calls[2][0])).toContain("REPEATED");
    expect(String(d.alert.mock.calls[0][0])).not.toContain("REPEATED");
  });
  it("skips when another run is in progress", async () => {
    await ctx.db.importRun.create({ data: { source: "t5", status: "running" } });
    expect(await runImport(ctx.db, make("t5", async () => [item("1")]), deps())).toEqual({ status: "skipped" });
  });
  it("still stores the failure when the alert channel is down", async () => {
    const d = { ...deps(), alert: vi.fn(async (_s: string, _b: string) => { void _s; void _b; throw new Error("smtp down"); }) };
    const r = await runImport(ctx.db, make("t6", async () => { throw new Error("boom"); }), d);
    expect(r.status).toBe("failed");
    expect((await ctx.db.importRun.findFirst({ where: { source: "t6" } }))?.error).toBe("boom");
  });
});
