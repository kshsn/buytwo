import { describe, expect, it } from "vitest";
import { adLabel, ATTRIBUTION_COOKIE, parseAttribution, readAttribution, serializeAttribution } from "./attribution";

describe("parseAttribution", () => {
  it("reads campaign, ad set and ad from a Meta ad link", () => {
    const a = parseAttribution("?fbclid=abc&utm_source=fb&utm_medium=paid&utm_id=111&utm_campaign=111&utm_term=222&utm_content=333");
    expect(a).toEqual({ s: "fb", c: "111", a: "222", d: "333" });
  });
  it("returns null for a visit with no utm_source", () => {
    expect(parseAttribution("?q=dress")).toBeNull();
    expect(parseAttribution("")).toBeNull();
  });
  it("keeps the source when an id is malformed", () => {
    expect(parseAttribution("?utm_source=fb&utm_term=<script>")).toEqual({ s: "fb" });
  });
  it("drops a malformed source", () => {
    expect(parseAttribution("?utm_source=a b!")).toBeNull();
  });
});

describe("readAttribution", () => {
  it("round-trips through the cookie value", () => {
    const a = { s: "fb", c: "111", a: "222", d: "333" };
    expect(readAttribution(`x=1; ${ATTRIBUTION_COOKIE}=${serializeAttribution(a)}; y=2`)).toEqual(a);
  });
  it("returns null when the cookie is missing or broken", () => {
    expect(readAttribution(null)).toBeNull();
    expect(readAttribution("x=1")).toBeNull();
    expect(readAttribution(`${ATTRIBUTION_COOKIE}=%7Bnot-json`)).toBeNull();
    expect(readAttribution(`${ATTRIBUTION_COOKIE}=${encodeURIComponent('{"s":"fb","c":"<b>"}')}`)).toBeNull();
  });
});

describe("adLabel", () => {
  it("is null for a direct visitor", () => {
    expect(adLabel({ adSource: null, adCampaignId: null, adSetId: null, adId: null })).toBeNull();
  });
  it("names the ad set and ad when known, ids otherwise", () => {
    expect(adLabel({ adSource: "fb", adCampaignId: "1", adSetId: "120249423150750489", adId: "999" })).toBe("Meta — أطفال (عدن، تعز، صنعاء، إب) · 999");
  });
});

describe("Google ad clicks", () => {
  it("counts a gclid click as a Google visit even without utm tags", () => {
    expect(parseAttribution("?gclid=Cj0KCQ")).toEqual({ s: "google" });
  });
  it("labels Google visits", () => {
    expect(adLabel({ adSource: "google", adCampaignId: "5", adSetId: null, adId: null })).toBe("Google");
  });
});
