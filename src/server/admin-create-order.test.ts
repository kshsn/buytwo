import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOrderForCustomer, customerWhatsappDigits, searchProductsForAdmin } from "./admin-create-order";
import { upsertProduct } from "./catalog";
import { defaultRules } from "@/lib/pricing";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let pid: string;
let n = 0;

const order = (over: object = {}) => ({
  idempotencyKey: `admin-key-${++n}-abcdefgh`, customerName: "سارة", phone: "775551234", city: "عدن",
  items: [{ productId: pid, size: "", quantity: 1 }], ...over,
});

beforeAll(async () => {
  ctx = await createTestDb();
  await ctx.db.fxRate.create({ data: { date: "2026-12-18", egpPerUsd: 50 } });
  pid = (await upsertProduct(ctx.db, { source: "s", sourceId: "ZX99", title: "فستان صيفي", category: "women", priceEgp: 1000 })).id;
});
afterAll(async () => {
  await ctx.close();
});

describe("searchProductsForAdmin", () => {
  it("returns null without an admin", async () => {
    expect(await searchProductsForAdmin(ctx.db, null, "فستان")).toBeNull();
  });
  it("finds a product by its source code", async () => {
    const hits = await searchProductsForAdmin(ctx.db, "a1", "zx99");
    expect(hits?.map((h) => h.id)).toEqual([pid]);
  });
  it("finds a product by a word of its title", async () => {
    const hits = await searchProductsForAdmin(ctx.db, "a1", "صيفي");
    expect(hits?.length).toBe(1);
  });
  it("returns nothing for a one-letter query", async () => {
    expect(await searchProductsForAdmin(ctx.db, "a1", "ف")).toEqual([]);
  });
});

describe("customerWhatsappDigits", () => {
  it("adds the Yemen code to a local number", () => {
    expect(customerWhatsappDigits("775551234")).toBe("967775551234");
  });
  it("replaces a leading zero with the Yemen code", () => {
    expect(customerWhatsappDigits("0775551234")).toBe("967775551234");
  });
  it("keeps a full international number", () => {
    expect(customerWhatsappDigits("+967 775 551 234")).toBe("967775551234");
  });
});

describe("createOrderForCustomer", () => {
  it("refuses without an admin", async () => {
    expect(await createOrderForCustomer(ctx.db, null, order(), defaultRules, 10)).toEqual({ ok: false, error: "unauthorized" });
  });
  it("saves the order with prices locked and a customer WhatsApp link", async () => {
    const r = await createOrderForCustomer(ctx.db, "a1", order(), defaultRules, 10);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.whatsapp).toContain("https://wa.me/967775551234?text=");
      expect(r.message).toContain(r.ref);
      expect(r.totalCents).toBeGreaterThan(0);
    }
  });
  it("returns the same order when the same key is sent twice", async () => {
    const o = order();
    const a = await createOrderForCustomer(ctx.db, "a1", o, defaultRules, 10);
    const b = await createOrderForCustomer(ctx.db, "a1", o, defaultRules, 10);
    expect(a.ok && b.ok && a.number === b.number).toBe(true);
  });
  it("rejects an invalid city as invalid", async () => {
    expect(await createOrderForCustomer(ctx.db, "a1", order({ city: "القمر" }), defaultRules, 10)).toEqual({ ok: false, error: "invalid" });
  });
  it("reports an unknown product as unavailable", async () => {
    const r = await createOrderForCustomer(ctx.db, "a1", order({ items: [{ productId: "nope", size: "", quantity: 1 }] }), defaultRules, 10);
    expect(r.ok).toBe(false);
  });
});
