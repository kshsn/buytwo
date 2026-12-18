import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseAmazonSearch, parseEgp } from "./amazon-parser";

const html = readFileSync(path.resolve(process.cwd(), "src/importers/fixtures/amazon-cards.html"), "utf8");

describe("parseEgp", () => {
  it("reads Arabic-formatted prices", () => {
    expect(parseEgp("‏420.00&nbsp;جنيه")).toBe(420);
    expect(parseEgp("1,299.50 جنيه")).toBe(1299.5);
    expect(parseEgp("")).toBeNull();
    expect(parseEgp("غير متاح")).toBeNull();
  });
});

describe("parseAmazonSearch", () => {
  const items = parseAmazonSearch(html, "women");
  it("returns only real cards, one per ASIN", () => expect(items.map((i) => i.sourceId)).toEqual([
    "B0H2HQFHV6", "B0G4SGWFL6", "B0FR1ZP6C9", "B0NOPRICE1",
  ]));
  it("reads the full Arabic title and current price", () => {
    expect(items[0].title).toContain("فستان بيزيك");
    expect(items[0].priceEgp).toBe(420);
    expect(items[0].category).toBe("women");
    expect(items[0].sourceUrl).toBe("https://www.amazon.eg/dp/B0H2HQFHV6");
  });
  it("uses the current price, not the old crossed-out one", () => expect(items[1].priceEgp).toBe(449.1));
  it("upsizes the image and leaves a missing price null", () => {
    expect(items[0].images[0]).toContain("_AC_UL800_");
    expect(items[3].priceEgp).toBeNull();
  });
  it("returns nothing for an empty page", () => expect(parseAmazonSearch("<html></html>", "x")).toEqual([]));
});
