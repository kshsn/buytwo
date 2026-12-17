import { describe, expect, it } from "vitest";
import { priceCart, unitPriceCents } from "./pricing";

const RATE = 50; // 1000 EGP = $20

describe("pricing", () => {
  it("one item: $36 + $10 = $46", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 1 }], RATE)!;
    expect(c.lines[0].unitCents).toBe(3600);
    expect(c.totalCents).toBe(4600);
    expect(c.multiDiscountApplied).toBe(false);
  });
  it("two different items: $24 each + $10 once = $58", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 1 }, { priceEgp: 1000, quantity: 1 }], RATE)!;
    expect(c.totalCents).toBe(5800);
    expect(c.multiDiscountApplied).toBe(true);
  });
  it("quantity 2 of one item counts as 2+ items", () => {
    const c = priceCart([{ priceEgp: 1000, quantity: 2 }], RATE)!;
    expect(c.totalCents).toBe(5800);
  });
  it("going back to one item returns to x1.8", () => {
    expect(priceCart([{ priceEgp: 1000, quantity: 1 }], RATE)!.totalCents).toBe(4600);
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
