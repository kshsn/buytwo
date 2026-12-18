import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bulkVisibility, getOrderDetail, listOrders, recordReturn, setOrderStatus } from "./admin-orders";
import { upsertProduct } from "./catalog";
import { createOrder } from "./orders";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let pid: string;
let n = 0;

async function newOrder(city = "عدن") {
  const r = await createOrder(ctx.db, {
    idempotencyKey: `key-${++n}-abcdefgh`, customerName: "سارة", phone: "+967700000000", city,
    items: [{ productId: pid, size: "", quantity: 1 }],
  });
  if (!r.ok) throw new Error("order failed");
  return r.order;
}
async function walk(id: string, upTo: string, at: Date) {
  for (const s of ["slip_received", "verified", "bought", "shipped"]) {
    await setOrderStatus(ctx.db, "a1", id, s, at);
    if (s === upTo) break;
  }
}

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  pid = (await upsertProduct(ctx.db, { source: "s", sourceId: "A", title: "منتج", category: "women", priceEgp: 1000 })).id;
});
afterAll(async () => {
  await ctx.close();
});

describe("setOrderStatus", () => {
  it("rejects without an admin", async () => {
    const o = await newOrder();
    expect(await setOrderStatus(ctx.db, null, o.id, "slip_received")).toEqual({ ok: false, error: "unauthorized" });
  });
  it("rejects an unknown status", async () => {
    const o = await newOrder();
    expect(await setOrderStatus(ctx.db, "a1", o.id, "teleported")).toEqual({ ok: false, error: "invalid_status" });
  });
  it("cannot jump to bought before verified", async () => {
    const o = await newOrder();
    expect(await setOrderStatus(ctx.db, "a1", o.id, "bought")).toEqual({ ok: false, error: "bad_step" });
  });
  it("records the admin and time of each change", async () => {
    const o = await newOrder();
    await setOrderStatus(ctx.db, "a1", o.id, "slip_received");
    const d = await getOrderDetail(ctx.db, "a1", o.id);
    expect(d?.events[0]).toMatchObject({ status: "slip_received", adminId: "a1" });
  });
  it("setting the same status twice leaves one history entry", async () => {
    const o = await newOrder();
    await setOrderStatus(ctx.db, "a1", o.id, "slip_received");
    await setOrderStatus(ctx.db, "a1", o.id, "slip_received");
    expect((await ctx.db.orderEvent.count({ where: { orderId: o.id } }))).toBe(1);
  });
});

describe("listOrders", () => {
  it("denies without an admin", async () => {
    expect(await listOrders(ctx.db, null)).toEqual({ ok: false, error: "unauthorized" });
  });
  it("finds an order by number", async () => {
    const o = await newOrder("المكلا");
    const r = await listOrders(ctx.db, "a1", { q: String(o.number) });
    expect(r.ok && r.orders.map((x) => x.number)).toEqual([o.number]);
  });
  it("finds orders by part of a city", async () => {
    await newOrder("الحديدة");
    const r = await listOrders(ctx.db, "a1", { q: "حديد" });
    expect(r.ok && r.orders.every((x) => x.city === "الحديدة")).toBe(true);
  });
  it("lists newest first", async () => {
    const r = await listOrders(ctx.db, "a1");
    expect(r.ok && r.orders[0].number).toBeGreaterThan(r.ok ? r.orders[r.orders.length - 1].number : 0);
  });
  it("marks an order verified over 6 days ago and not shipped as overdue", async () => {
    const o = await newOrder();
    await walk(o.id, "verified", new Date("2026-12-01T00:00:00Z"));
    const r = await listOrders(ctx.db, "a1", { overdueOnly: true }, new Date("2026-12-18T00:00:00Z"));
    expect(r.ok && r.orders.some((x) => x.id === o.id)).toBe(true);
  });
  it("does not mark a shipped order overdue", async () => {
    const o = await newOrder();
    await walk(o.id, "shipped", new Date("2026-12-01T00:00:00Z"));
    const r = await listOrders(ctx.db, "a1", { overdueOnly: true }, new Date("2026-12-18T00:00:00Z"));
    expect(r.ok && r.orders.some((x) => x.id === o.id)).toBe(false);
  });
});

describe("recordReturn", () => {
  it("refuses an order that is not shipped", async () => {
    const o = await newOrder();
    expect(await recordReturn(ctx.db, "a1", o.id)).toEqual({ ok: false, error: "not_shipped" });
  });
  it("records once and warns when past 10 days", async () => {
    const o = await newOrder();
    await walk(o.id, "shipped", new Date("2026-12-01T00:00:00Z"));
    const now = new Date("2026-12-18T00:00:00Z");
    expect(await recordReturn(ctx.db, "a1", o.id, now)).toEqual({ ok: true, created: true, pastPolicy: true });
    expect(await recordReturn(ctx.db, "a1", o.id, now)).toEqual({ ok: true, created: false, pastPolicy: true });
  });
  it("does not warn within 10 days", async () => {
    const o = await newOrder();
    await walk(o.id, "shipped", new Date("2026-12-15T00:00:00Z"));
    const r = await recordReturn(ctx.db, "a1", o.id, new Date("2026-12-18T00:00:00Z"));
    expect(r.ok && r.pastPolicy).toBe(false);
  });
});

describe("bulkVisibility", () => {
  it("hides the selected products and reports the count", async () => {
    expect(await bulkVisibility(ctx.db, "a1", [pid], false)).toEqual({ ok: true, changed: 1 });
  });
  it("a second identical hide changes nothing", async () => {
    expect(await bulkVisibility(ctx.db, "a1", [pid], false)).toEqual({ ok: true, changed: 0 });
  });
  it("unhide brings them back", async () => {
    expect(await bulkVisibility(ctx.db, "a1", [pid], true)).toEqual({ ok: true, changed: 1 });
  });
  it("rejects an empty selection and no admin", async () => {
    expect(await bulkVisibility(ctx.db, "a1", [], false)).toEqual({ ok: false, error: "empty" });
    expect(await bulkVisibility(ctx.db, null, [pid], false)).toEqual({ ok: false, error: "unauthorized" });
  });
});
