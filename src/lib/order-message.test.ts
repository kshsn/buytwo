import { describe, expect, it } from "vitest";
import { buildOrderMessage, orderRef } from "./order-message";

const order = {
  number: 42, city: "عدن", customerName: "سارة", totalCents: 5800, logisticsCents: 1000,
  items: [
    { title: "فستان", code: "B0H2HQFHV6", productId: "p1", sourceUrl: "https://www.amazon.eg/dp/B0H2HQFHV6", size: "M", quantity: 1, unitCents: 2400 },
    { title: "حجاب", code: "B0AAAAAAAA", size: "", quantity: 1, unitCents: 2400 },
  ],
};

describe("buildOrderMessage", () => {
  const text = buildOrderMessage(order, 10, "https://gatehub.store/");
  it("has the order number, city, total and return reminder", () => {
    expect(orderRef(42)).toBe("GH-00042");
    expect(text).toContain("GH-00042");
    expect(text).toContain("عدن");
    expect(text).toContain("217.50 ر.س");
    expect(text).toContain("10 أيام");
  });
  it("lists each item with its code and link, size only when there is one", () => {
    expect(text).toContain("B0H2HQFHV6 — https://gatehub.store/product/p1");
    expect(text).toContain("المقاس: M");
    expect(text.split("المقاس").length - 1).toBe(1);
  });
  it("never puts the supplier's link in the customer's message", () => {
    expect(text).not.toContain("amazon");
    expect(buildOrderMessage(order)).not.toContain("amazon");
  });
  it("links the payment page when the site url is known", () => expect(text).toContain("طريقة الدفع: https://gatehub.store/payment"));
  it("has no payment link when the site url is unknown", () => expect(buildOrderMessage(order)).not.toContain("/payment"));
  it("uses the configured number of return days", () => expect(buildOrderMessage(order, 14)).toContain("14 أيام"));
});
