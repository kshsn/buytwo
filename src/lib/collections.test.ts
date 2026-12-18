import { describe, expect, it } from "vitest";
import { collectionWhere, getCollection } from "./collections";

describe("collections", () => {
  it("offers start at 15% off", () => expect(collectionWhere("offers")).toEqual({ discountPct: { gte: 15 } }));
  it("deals start at 35% off", () => expect(collectionWhere("deals")).toEqual({ discountPct: { gte: 35 } }));
  it("top rated needs a high rating and enough reviews", () =>
    expect(collectionWhere("top-rated")).toEqual({ rating: { gte: 4.3 }, reviewCount: { gte: 25 } }));
  it("knows its slugs", () => expect(getCollection("deals")?.name).toBe("صفقات"));
  it("returns nothing for an unknown slug", () => expect(getCollection("x")).toBeUndefined());
});
