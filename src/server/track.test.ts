import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "./test-db";
import { funnelReport, recordEvent } from "./track";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
const kids = { s: "fb", c: "1", a: "120249423150750489", d: "9" };
const NOW = new Date("2026-12-22T12:00:00Z");

async function step(visitor: string, e: string, extra: { p?: string; d?: string } = {}, ad: typeof kids | null = null, at = NOW) {
  return recordEvent(ctx.db, { v: visitor, e, ...extra }, ad, at);
}

beforeAll(async () => { ctx = await createTestDb(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await ctx.db.trackEvent.deleteMany(); });

describe("recordEvent", () => {
  it("stores a step with the ad it came from", async () => {
    await step("visitor-aaaa", "page_view", { p: "/category/kids" }, kids);
    const row = await ctx.db.trackEvent.findFirstOrThrow();
    expect([row.event, row.path, row.adSource, row.adSetId]).toEqual(["page_view", "/category/kids", "fb", "120249423150750489"]);
  });
  it("refuses an event name we do not track", async () => {
    expect((await step("visitor-aaaa", "hack")).ok).toBe(false);
    expect(await ctx.db.trackEvent.count()).toBe(0);
  });
  it("refuses a bad visitor id and a detail that looks like typed text", async () => {
    expect((await step("x", "page_view")).ok).toBe(false);
    expect((await step("visitor-aaaa", "submit_blocked", { d: "+967 777 123" })).ok).toBe(false);
    expect(await ctx.db.trackEvent.count()).toBe(0);
  });
});

describe("funnelReport", () => {
  it("refuses a request with no admin", async () => {
    expect(await funnelReport(ctx.db, null, 7, NOW)).toEqual({ ok: false, error: "unauthorized" });
  });
  it("counts each visitor once per step and groups them by ad", async () => {
    await step("visitor-aaaa", "page_view", { p: "/category/kids" }, kids);
    await step("visitor-aaaa", "page_view", { p: "/product/x" }, kids);
    await step("visitor-aaaa", "page_view", { p: "/product/y" }, kids);
    await step("visitor-aaaa", "add_to_cart", {}, kids);
    await step("visitor-aaaa", "page_view", { p: "/cart" }, kids);
    await step("visitor-bbbb", "page_view", { p: "/category/kids" }, kids);
    await step("visitor-bbbb", "scroll_50", { p: "/category/kids" }, kids);
    await step("visitor-cccc", "page_view", { p: "/" });
    const r = await funnelReport(ctx.db, "a1", 7, NOW);
    expect(r.ok && r.rows).toEqual([
      { label: expect.stringContaining("أطفال"), visitors: 2, scrolled: 1, product: 1, added: 1, cart: 1, formStarted: 0, tried: 0, ordered: 0 },
      { label: "زيارة مباشرة", visitors: 1, scrolled: 0, product: 0, added: 0, cart: 0, formStarted: 0, tried: 0, ordered: 0 },
    ]);
  });
  it("keeps the ad a visitor first arrived with, even when later steps carry none", async () => {
    await step("visitor-aaaa", "page_view", { p: "/" }, kids);
    await step("visitor-aaaa", "page_view", { p: "/cart" }, null);
    const r = await funnelReport(ctx.db, "a1", 7, NOW);
    expect(r.ok && r.rows.map((x) => [x.visitors, x.cart])).toEqual([[1, 1]]);
  });
  it("reports form steps: filled fields, blocked fields and errors", async () => {
    await step("visitor-aaaa", "form_start");
    await step("visitor-aaaa", "field_name");
    await step("visitor-aaaa", "submit_blocked", { d: "phone" });
    await step("visitor-aaaa", "submit_blocked", { d: "phone" });
    await step("visitor-bbbb", "submit_ok");
    await step("visitor-bbbb", "submit_error", { d: "network" });
    const r = await funnelReport(ctx.db, "a1", 7, NOW);
    expect(r.ok && [r.fields, r.blocked, r.errors]).toEqual([{ name: 1, phone: 0, city: 0 }, { phone: 1 }, { network: 1 }]);
    expect(r.ok && r.rows[0]).toMatchObject({ formStarted: 1, tried: 2, ordered: 0 });
  });
  it("ignores steps older than the chosen period", async () => {
    await step("visitor-aaaa", "page_view", { p: "/" }, kids, new Date("2026-12-01T00:00:00Z"));
    const r = await funnelReport(ctx.db, "a1", 7, NOW);
    expect(r.ok && r.rows).toEqual([]);
  });
});
