import { describe, expect, it } from "vitest";
import { minCleanPhotos } from "./suit-photos";

describe("minCleanPhotos", () => {
  it("lets a men's suit show with one photo", () => {
    expect(minCleanPhotos("men", "بدلة رجالي كلاسيك اسود", 2)).toBe(1);
  });
  it("keeps two photos for trousers that mention suits", () => {
    expect(minCleanPhotos("men", "بنطلون بدلة كلاسيكية بلون اسود", 2)).toBe(2);
  });
  it("keeps two photos for other categories and other items", () => {
    expect(minCleanPhotos("women", "بدلة نسائية", 2)).toBe(2);
    expect(minCleanPhotos("men", "تيشيرت رجالي", 2)).toBe(2);
  });
});
