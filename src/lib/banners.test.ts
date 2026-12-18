import { describe, expect, it } from "vitest";
import { activeBanner, parseBanners } from "./banners";

const list = parseBanners(JSON.stringify([
  { text: "رمضان", start: "2027-02-01", end: "2027-03-30" },
  { text: "العيد", start: "2027-03-20", end: "2027-04-05" },
]));

describe("banners", () => {
  it("shows the banner in range, none outside", () => {
    expect(activeBanner(list, "2027-02-10")?.text).toBe("رمضان");
    expect(activeBanner(list, "2027-06-01")).toBeNull();
  });
  it("later start wins when two overlap", () => expect(activeBanner(list, "2027-03-25")?.text).toBe("العيد"));
  it("includes the first and last day", () => {
    expect(activeBanner(list, "2027-02-01")?.text).toBe("رمضان");
    expect(activeBanner(list, "2027-04-05")?.text).toBe("العيد");
  });
  it("ignores empty or broken config", () => {
    expect(parseBanners("")).toEqual([]);
    expect(parseBanners("not json")).toEqual([]);
    expect(parseBanners('[{"text":""}]')).toEqual([]);
    expect(activeBanner([], "2027-01-01")).toBeNull();
  });
});
