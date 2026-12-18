import { describe, expect, it } from "vitest";
import { parseAmazonGallery } from "./amazon-detail";

const u = (id: string, size = "SL1248") => `https://m.media-amazon.com/images/I/${id}._AC_${size}_.jpg`;

describe("parseAmazonGallery", () => {
  it("returns every angle in order", () => {
    const html = `"hiRes":"${u("AAA")}","hiRes":"${u("BBB")}"`;
    expect(parseAmazonGallery(html)).toEqual([u("AAA"), u("BBB")]);
  });
  it("drops duplicates of the same image", () => {
    const html = `"hiRes":"${u("AAA")}","large":"${u("AAA", "SL500")}","hiRes":"${u("BBB")}"`;
    expect(parseAmazonGallery(html)).toEqual([u("AAA"), u("BBB")]);
  });
  it("falls back to the large version when there is no hiRes", () => {
    expect(parseAmazonGallery(`"large":"${u("CCC", "SL500")}"`)).toEqual([u("CCC", "SL500")]);
  });
  it("ignores non-https links and null entries", () => {
    expect(parseAmazonGallery(`"hiRes":null,"large":"http://x/I/ZZZ.jpg"`)).toEqual([]);
  });
  it("keeps at most 12 images", () => {
    const html = Array.from({ length: 15 }, (_, i) => `"hiRes":"${u("IMG" + i)}"`).join(",");
    expect(parseAmazonGallery(html)).toHaveLength(12);
  });
  it("returns nothing for a page without a gallery", () => {
    expect(parseAmazonGallery("<html></html>")).toEqual([]);
  });
});
