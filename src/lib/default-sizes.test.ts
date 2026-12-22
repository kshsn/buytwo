import { describe, expect, it } from "vitest";
import { defaultSizes } from "./default-sizes";

describe("defaultSizes", () => {
  it("gives letter sizes for clothes", () => {
    expect(defaultSizes("women")).toEqual(["S", "M", "L", "XL", "XXL"]);
    expect(defaultSizes("men")).toContain("XL");
  });
  it("gives numbers for shoes", () => {
    expect(defaultSizes("shoes")).toContain("41");
  });
  it("gives age ranges for kids", () => {
    expect(defaultSizes("kids")[0]).toBe("0–3 أشهر");
  });
  it("gives nothing for things without sizes", () => {
    expect(defaultSizes("bags")).toEqual([]);
    expect(defaultSizes("unknown")).toEqual([]);
  });
});
