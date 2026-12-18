import { describe, expect, it } from "vitest";
import { addLine, cartTotals, isValidCart, removeLine, setQuantity, type CartLine } from "./cart";

const line = (over: Partial<CartLine> = {}): CartLine => ({
  productId: "p1", title: "فستان", image: null, code: "B0X", size: "M", quantity: 1,
  singleCents: 3600, multiCents: 2400, ...over,
});

describe("cart", () => {
  it("merges the same item and size into one line", () => {
    const c = addLine(addLine([], line()), line());
    expect(c).toHaveLength(1);
    expect(c[0].quantity).toBe(2);
  });
  it("keeps different sizes as separate lines", () => {
    expect(addLine(addLine([], line()), line({ size: "L" }))).toHaveLength(2);
  });
  it("caps quantity at 10", () => {
    expect(addLine([line({ quantity: 10 })], line())[0].quantity).toBe(10);
  });
  it("setting quantity below 1 removes the line", () => {
    expect(setQuantity([line()], "p1", "M", 0)).toEqual([]);
    expect(removeLine([line()], "p1", "M")).toEqual([]);
  });
});

describe("cartTotals", () => {
  it("one item: $36 + $10 = $46", () => expect(cartTotals([line()]).totalCents).toBe(4600));
  it("two different items: $24 each + $10 once = $58", () => {
    const t = cartTotals([line(), line({ productId: "p2" })]);
    expect(t.totalCents).toBe(5800);
    expect(t.multi).toBe(true);
  });
  it("quantity 2 of one item counts as 2+", () => expect(cartTotals([line({ quantity: 2 })]).totalCents).toBe(5800));
  it("returns to the single price when back to one item", () => {
    const two = [line(), line({ productId: "p2" })];
    expect(cartTotals(removeLine(two, "p2", "M")).totalCents).toBe(4600);
  });
  it("an empty cart costs nothing, not even logistics", () => expect(cartTotals([]).totalCents).toBe(0));
});

describe("isValidCart", () => {
  it("accepts a good cart and rejects junk", () => {
    expect(isValidCart([line()])).toBe(true);
    expect(isValidCart("x")).toBe(false);
    expect(isValidCart([{ productId: 1 }])).toBe(false);
    expect(isValidCart([line({ quantity: 0 })])).toBe(false);
  });
});
