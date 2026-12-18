import { describe, expect, it } from "vitest";
import { whatsappLink } from "./whatsapp";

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
