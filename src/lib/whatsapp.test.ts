import { describe, expect, it } from "vitest";
import { productShareLines, shareLink, whatsappLink } from "./whatsapp";

describe("whatsappLink", () => {
  it("builds a wa.me link with encoded text", () => {
    expect(whatsappLink("+967 700 000 000", "مرحبا")).toBe(`https://wa.me/967700000000?text=${encodeURIComponent("مرحبا")}`);
  });
  it("returns null when the number is missing or too short", () => {
    expect(whatsappLink(undefined, "x")).toBeNull();
    expect(whatsappLink("", "x")).toBeNull();
    expect(whatsappLink("12", "x")).toBeNull();
  });
});

describe("shareLink", () => {
  it("has no fixed recipient so the person picks the contact", () => {
    expect(shareLink(["a"], "https://x.test/p").startsWith("https://wa.me/?text=")).toBe(true);
  });
  it("puts the lines first and the page link last, one per line", () => {
    const text = decodeURIComponent(shareLink(["اسم", "السعر: 10 ر.س"], "https://x.test/product/1").split("text=")[1]);
    expect(text).toBe("اسم\nالسعر: 10 ر.س\nhttps://x.test/product/1");
  });
  it("keeps & and # in the message from breaking the link", () => {
    expect(shareLink(["a&b #1"], "https://x.test/").includes("a%26b%20%231")).toBe(true);
  });
});

describe("productShareLines", () => {
  it("gives the product name then its price", () => {
    expect(productShareLines({ title: "فستان", price: "50.00 ر.س" })).toEqual(["فستان", "السعر: 50.00 ر.س"]);
  });
});
