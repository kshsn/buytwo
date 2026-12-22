import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setVisibility, upsertProduct } from "./catalog";
import { createOrder, flagOutOfStock } from "./orders";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let a: string;
let b: string;
let sized: string;

const who = { customerName: "سارة", phone: "+967 700 000 000", city: "عدن" };
const key = (n: string) => `key-${n}-123456`;

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  const mk = (id: string, over = {}) =>
    upsertProduct(ctx.db, { source: "s", sourceId: id, title: `منتج ${id}`, category: "women", priceEgp: 1000, ...over });
  a = (await mk("A")).id;
  b = (await mk("B")).id;
  sized = (await mk("S", { sizes: ["M", "L"] })).id;
});
afterAll(async () => {
  await ctx.close();
});

describe("createOrder", () => {
  it("one item: locks $30 + $10 = $40", async () => {
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("1"), items: [{ productId: a, size: "", quantity: 1 }] });
    expect(r.ok && r.order.totalCents).toBe(4000);
    expect(r.ok && r.order.items[0].unitCents).toBe(3000);
  });
  it("two equal items: $30 + $24 + $10 once = $64", async () => {
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("2"), items: [{ productId: a, size: "", quantity: 1 }, { productId: b, size: "", quantity: 1 }] });
    expect(r.ok && r.order.totalCents).toBe(6400);
  });
  it("saves the ad it came from", async () => {
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("ad"), items: [{ productId: a, size: "", quantity: 1 }] }, undefined, { s: "fb", c: "111", a: "222", d: "333" });
    expect(r.ok && [r.order.adSource, r.order.adCampaignId, r.order.adSetId, r.order.adId]).toEqual(["fb", "111", "222", "333"]);
  });
  it("accepts a phone typed with Arabic digits and saves it with ordinary digits", async () => {
    const r = await createOrder(ctx.db, { ...who, phone: "٧٧٧ ١٢٣ ٤٥٦", idempotencyKey: key("arabic-digits"), items: [{ productId: a, size: "", quantity: 1 }] });
    expect(r.ok && r.order.phone).toBe("777 123 456");
  });
  it("still rejects a phone with letters", async () => {
    const r = await createOrder(ctx.db, { ...who, phone: "abc12345", idempotencyKey: key("bad-phone"), items: [{ productId: a, size: "", quantity: 1 }] });
    expect(r.ok).toBe(false);
  });
  it("leaves the ad empty for a direct visitor", async () => {
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("direct"), items: [{ productId: a, size: "", quantity: 1 }] });
    expect(r.ok && r.order.adSource).toBeNull();
  });
  it("the same key twice gives one order", async () => {
    const input = { ...who, idempotencyKey: key("3"), items: [{ productId: a, size: "", quantity: 1 }] };
    const [x, y] = await Promise.all([createOrder(ctx.db, input), createOrder(ctx.db, input)]);
    expect(x.ok && y.ok && x.order.id === y.order.id).toBe(true);
    expect(await ctx.db.order.count({ where: { idempotencyKey: key("3") } })).toBe(1);
  });
  it("keeps the locked price when the product price changes later", async () => {
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("4"), items: [{ productId: a, size: "", quantity: 1 }] });
    await upsertProduct(ctx.db, { source: "s", sourceId: "A", title: "منتج A", category: "women", priceEgp: 5000 });
    const saved = await ctx.db.order.findFirstOrThrow({ where: { idempotencyKey: key("4") } });
    expect(r.ok && saved.totalCents).toBe(4000);
  });
  it("numbers orders uniquely", async () => {
    const o = await ctx.db.order.findMany({ select: { number: true } });
    expect(new Set(o.map((x) => x.number)).size).toBe(o.length);
  });
  it("rejects a hidden product and says which one", async () => {
    await setVisibility(ctx.db, b, false);
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("5"), items: [{ productId: b, size: "", quantity: 1 }] });
    expect(r).toEqual({ ok: false, error: "unavailable", removed: [b] });
    await setVisibility(ctx.db, b, true);
  });
  it("requires a listed size when the product has sizes", async () => {
    const bad = await createOrder(ctx.db, { ...who, idempotencyKey: key("6"), items: [{ productId: sized, size: "XL", quantity: 1 }] });
    expect(bad.ok).toBe(false);
    const good = await createOrder(ctx.db, { ...who, idempotencyKey: key("7"), items: [{ productId: sized, size: "M", quantity: 1 }] });
    expect(good.ok).toBe(true);
  });
  it("rejects missing name, bad phone, unknown city, empty cart", async () => {
    const base = { ...who, idempotencyKey: key("8"), items: [{ productId: a, size: "", quantity: 1 }] };
    for (const bad of [{ customerName: "" }, { phone: "abc" }, { city: "باريس" }, { items: [] }]) {
      expect((await createOrder(ctx.db, { ...base, ...bad })).ok).toBe(false);
    }
  });
  it("saves nothing when the rate is missing", async () => {
    await ctx.db.fxRate.deleteMany();
    const r = await createOrder(ctx.db, { ...who, idempotencyKey: key("9"), items: [{ productId: a, size: "", quantity: 1 }] });
    expect(r).toEqual({ ok: false, error: "rate_unavailable" });
    await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  });
});

describe("flagOutOfStock", () => {
  it("needs an admin, flags once", async () => {
    const o = await ctx.db.order.findFirstOrThrow({ include: { items: true } });
    await expect(flagOutOfStock(ctx.db, null, o.items[0].id)).rejects.toThrow("unauthorized");
    expect(await flagOutOfStock(ctx.db, "admin1", o.items[0].id)).toBe(1);
    expect(await flagOutOfStock(ctx.db, "admin1", o.items[0].id)).toBe(0);
  });
});
