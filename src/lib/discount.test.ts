import { describe, expect, it } from "vitest";
import { discountPercent } from "./discount";

describe("discountPercent", () => {
  it("rounds the percentage off", () => expect(discountPercent(1000, 750)).toBe(25));
  it("is null without an old price", () => expect(discountPercent(null, 500)).toBeNull());
  it("is null when the old price is not higher", () => expect(discountPercent(500, 500)).toBeNull());
  it("is null for a tiny difference that rounds to 0%", () => expect(discountPercent(1000, 996)).toBeNull());
  it("is null for an absurd 95% discount", () => expect(discountPercent(10000, 500)).toBeNull());
  it("is null for a zero price", () => expect(discountPercent(100, 0)).toBeNull());
});
