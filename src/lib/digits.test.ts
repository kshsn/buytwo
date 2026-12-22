import { describe, expect, it } from "vitest";
import { normalizeDigits } from "./digits";

describe("normalizeDigits", () => {
  it("turns Arabic-Indic digits into 0-9", () => {
    expect(normalizeDigits("٧٧٧١٢٣٤٥٦")).toBe("777123456");
  });
  it("turns Persian digits into 0-9", () => {
    expect(normalizeDigits("۰۹۱۲")).toBe("0912");
  });
  it("keeps ordinary digits, plus and spaces unchanged", () => {
    expect(normalizeDigits("+967 777-123 456")).toBe("+967 777-123 456");
  });
  it("handles a mix and an empty string", () => {
    expect(normalizeDigits("+٩٦٧ 777")).toBe("+967 777");
    expect(normalizeDigits("")).toBe("");
  });
});
