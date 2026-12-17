import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseNoonListing } from "./noon-parser";

const html = readFileSync(path.resolve(process.cwd(), "src/importers/fixtures/noon-cards.html"), "utf8");

describe("parseNoonListing", () => {
  const items = parseNoonListing(html, "women");
  it("finds only product cards", () => expect(items.map((i) => i.sourceId)).toEqual([
    "Z98D9701CD1BB648440FCZ", "Z5252109B689EFB4F76A3Z", "ZAAAAAAAAAAAAAAAAAAAZ",
  ]));
  it("reads the first layout", () => {
    expect(items[0]).toMatchObject({ title: expect.stringContaining("بيجامة"), priceEgp: 1162.5, category: "women" });
    expect(items[0].images).toHaveLength(1);
  });
  it("reads the second layout with several images", () => {
    expect(items[1]).toMatchObject({ title: "جيليز لوفر نسائي", priceEgp: 699 });
    expect(items[1].images).toHaveLength(2);
    expect(items[1].images[0]).not.toContain("?width");
    expect(items[1].sourceUrl).toBe("https://www.noon.com/egypt-ar/women-loafers/Z5252109B689EFB4F76A3Z/p/");
  });
  it("gives null price when missing so the runner skips it", () => expect(items[2].priceEgp).toBeNull());
  it("returns nothing for a page without cards", () => expect(parseNoonListing("<html></html>", "x")).toEqual([]));
});
