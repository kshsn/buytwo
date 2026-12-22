import { describe, expect, it } from "vitest";
import { autoReply, isOrderMessage, normalizeArabic } from "./whatsapp-replies";
import { toWhatsAppId } from "./whatsapp-phone";
import { buildOrderMessage } from "./order-message";

describe("autoReply", () => {
  it("answers payment, delivery, return and price questions", () => {
    expect(autoReply("كيف ادفع؟")?.key).toBe("payment");
    expect(autoReply("متى يوصل الطلب")?.key).toBe("delivery");
    expect(autoReply("هل فيه إرجاع")?.key).toBe("return");
    expect(autoReply("بكم هذا")?.key).toBe("price");
  });
  it("ignores diacritics and alef forms", () => {
    expect(normalizeArabic("إِرجَاع")).toBe("ارجاع");
  });
  it("matches whole words only", () => {
    expect(autoReply("كمبيوتر")).toBeNull();
  });
  it("returns null for unknown text so a person answers", () => {
    expect(autoReply("هل المقاس واسع؟")).toBeNull();
  });
});

describe("isOrderMessage", () => {
  it("recognises the message the site pre-fills", () => {
    const text = buildOrderMessage({ number: 12, city: "عدن", customerName: "أحمد", totalCents: 5000, logisticsCents: 1000, items: [] });
    expect(isOrderMessage(text)).toBe(true);
    expect(isOrderMessage("طلب جديد من فضلك")).toBe(false);
  });
});

describe("toWhatsAppId", () => {
  it("adds the Yemen code to local numbers", () => {
    expect(toWhatsAppId("771234567")).toBe("967771234567");
    expect(toWhatsAppId("0771234567")).toBe("967771234567");
    expect(toWhatsAppId("+967 77-123-4567")).toBe("967771234567");
    expect(toWhatsAppId("00967771234567")).toBe("967771234567");
  });
  it("keeps other countries that start with a plus", () => {
    expect(toWhatsAppId("+20 111 982 8889")).toBe("201119828889");
  });
  it("rejects numbers that are too short", () => {
    expect(toWhatsAppId("12345")).toBeNull();
  });
});
