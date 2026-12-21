import { describe, expect, it } from "vitest";
import { formatPrice } from "./money";
import { priceCart, unitPriceCents } from "./pricing";

describe("formatPrice", () => {
  it("shows US cents as Saudi riyals at 3.75", () => expect(formatPrice(1000)).toBe("37.50 ر.س"));
  it("shows zero", () => expect(formatPrice(0)).toBe("0.00 ر.س"));
  it("prices pieces in a multiple of 4 cents, so riyals need no rounding", () =>
    expect(unitPriceCents(449.1, 49.37, 1.5)! % 4).toBe(0));
  it("keeps the shown lines and shipping adding up to the shown total", () => {
    const c = priceCart([{ priceEgp: 449.1, quantity: 3 }, { priceEgp: 935, quantity: 1 }], 49.37)!;
    const riyals = (cents: number) => Number(formatPrice(cents).split(" ")[0]);
    const sum = c.lines.reduce((n, l) => n + riyals(l.lineCents), riyals(c.logisticsCents));
    expect(sum).toBeCloseTo(riyals(c.totalCents), 2);
  });
});
