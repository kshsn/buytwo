import { describe, expect, it } from "vitest";
import { priceCart, unitPriceCents } from "./pricing";

const RATE = 50; // 1000 EGP = $20

describe("pricing", () => {
  it("one item: $30 + $10 = $40", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 1 }], RATE)!;
    expect(c.lines[0].unitCents).toBe(3000);
    expect(c.totalCents).toBe(4000);
    expect(c.multiDiscountApplied).toBe(false);
  });
  it("two equal items: $30 + $24 + $10 once = $64", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 1 }, { priceEgp: 1000, quantity: 1 }], RATE)!;
    expect(c.totalCents).toBe(6400);
    expect(c.multiDiscountApplied).toBe(true);
  });
  it("quantity 2 of one item: first piece $30, second $24", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 2 }], RATE)!;
    expect([c.lines[0].lineCents, c.totalCents]).toEqual([5400, 6400]);
  });
  it("only the most expensive piece keeps the single price", () => {
    const c = priceCart([{ priceEgp: 100, quantity: 1 }, { priceEgp: 1000, quantity: 1 }], RATE)!;
    expect(c.lines.map((l) => l.lineCents)).toEqual([240, 3000]);
  });
  it("adding a cheap item never makes the order cheaper", () => {
    const one = priceCart([{ priceEgp: 5000, quantity: 1 }], RATE)!.totalCents;
    const two = priceCart([{ priceEgp: 5000, quantity: 1 }, { priceEgp: 10, quantity: 1 }], RATE)!.totalCents;
    expect(two).toBeGreaterThan(one);
  });
  it("adding a more expensive item never makes the order cheaper", () => {
    const one = priceCart([{ priceEgp: 100, quantity: 1 }], RATE)!.totalCents;
    const two = priceCart([{ priceEgp: 100, quantity: 1 }, { priceEgp: 5000, quantity: 1 }], RATE)!.totalCents;
    expect(two).toBeGreaterThan(one);
  });
  it("going back to one item returns to x1.5", () => {
    expect(priceCart([{ priceEgp: 1000, quantity: 1 }], RATE)!.totalCents).toBe(4000);
  });
  it("is deterministic", () => {
    const l = [{ priceEgp: 733.5, quantity: 1 }];
    expect(priceCart(l, 49.37)).toEqual(priceCart(l, 49.37));
  });
  it("rules can change without code", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 1 }], RATE, {
      singleMargin: 1.5, multiMargin: 1.1, multiThreshold: 3, logisticsCents: 500,
    })!;
    expect(c.totalCents).toBe(3000 + 500);
  });
  it("returns null for zero or missing price, rate or empty cart", () => {
    expect(unitPriceCents(0, RATE, 1.8)).toBeNull();
    expect(unitPriceCents(1000, 0, 1.8)).toBeNull();
    expect(unitPriceCents(NaN, RATE, 1.8)).toBeNull();
    expect(priceCart([], RATE)).toBeNull();
    expect(priceCart([{ priceEgp: 1000, quantity: 0 }], RATE)).toBeNull();
  });
});
