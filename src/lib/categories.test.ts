import { describe, expect, it } from "vitest";
import { CATEGORIES, getCategory } from "./categories";

describe("categories", () => {
  it("has unique slugs", () => {
    expect(new Set(CATEGORIES.map((c) => c.slug)).size).toBe(CATEGORIES.length);
  });
  it("gives every category a name and at least one search", () => {
    expect(CATEGORIES.every((c) => c.name && c.searches.length > 0)).toBe(true);
  });
  it("writes names and searches in Arabic", () => {
    expect(CATEGORIES.every((c) => /[\u0600-\u06FF]/.test(c.name) && c.searches.every((s) => /[\u0600-\u06FF]/.test(s.q)))).toBe(true);
  });
  it("finds a category by slug and ignores unknown slugs", () => {
    expect(getCategory("kids")?.ages).toBe(true);
    expect(getCategory("nope")).toBeUndefined();
  });
  it("keeps women and kids first-class: they stay in the menu", () => {
    expect(["women", "kids"].every((s) => getCategory(s))).toBe(true);
  });
});
