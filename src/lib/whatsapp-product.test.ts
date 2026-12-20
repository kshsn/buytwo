import { describe, expect, it } from "vitest";
import { productInquiryMessage, whatsappLink } from "./whatsapp";

describe("productInquiryMessage", () => {
  const msg = productInquiryMessage({ title: "فستان أحمر", code: "B0ABC12345", price: "$9.97" });
  it("names the item", () => expect(msg).toContain("فستان أحمر"));
  it("carries the code", () => expect(msg).toContain("الرمز: B0ABC12345"));
  it("carries the price", () => expect(msg).toContain("السعر: $9.97"));
  it("fits in a wa.me link", () => expect(whatsappLink("201119828889", msg)).toContain("wa.me/201119828889?text="));
});
