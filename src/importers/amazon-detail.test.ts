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

import { parseAmazonDetails } from "./amazon-detail";

const page = `
<span id="acrPopover" class="reviewCountTextLinkedHistogram noUnderline" title="4.4 من 5 نجوم"></span>
<span id="acrCustomerReviewText" class="a-size-base">(1,234)</span>
<span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">جنيه‎1,299.00‎</span></span>
<div id="productFactsDesktopExpander"><div class="a-section" role="list">
<div class="a-fixed-left-grid product-facts-detail"><div class="a-fixed-left-grid-col a-col-left" style="x"><span style="y"><span class="a-color-base">الخامة</span></span></div>
<div class="a-fixed-left-grid-col a-col-right"><span style="y"><span class="a-color-base">قطن &amp; بوليستر</span></span></div></div>
</div>
<ul class="a-unordered-list a-vertical a-spacing-small">
<li><span class="a-list-item a-size-base a-color-base">قماش ناعم ومريح</span></li>
<li><span class="a-list-item a-size-base a-color-base">قصة واسعة</span></li>
</ul></div>`;

describe("parseAmazonDetails", () => {
  const d = parseAmazonDetails(page);
  it("reads the rating and the review count", () => expect([d.rating, d.reviewCount]).toEqual([4.4, 1234]));
  it("reads the old price", () => expect(d.listPriceEgp).toBe(1299));
  it("reads the description lines", () => expect(d.bullets).toEqual(["قماش ناعم ومريح", "قصة واسعة"]));
  it("reads specs and decodes entities", () => expect(d.specs).toEqual([{ label: "الخامة", value: "قطن & بوليستر" }]));
  it("returns empty values for a page with none of it", () => {
    expect(parseAmazonDetails("<html></html>")).toEqual({ rating: null, reviewCount: null, listPriceEgp: null, bullets: [], specs: [] });
  });
  it("reads Arabic digits in a rating", () => expect(parseAmazonDetails('<span id="acrPopover" title="٤٫٢ من ٥ نجوم"></span>').rating).toBe(4.2));
});

describe("parseAmazonDetails old price in Amazon's nested markup", () => {
  const nested = '<span class="a-price a-text-price apex-basisprice-value" data-a-size="s" data-a-strike="true" data-a-color="secondary"><span class="a-offscreen"><span dir="rtl">جنيه</span>\u200e580.00\u200e</span><span aria-hidden="true" dir="ltr"><span dir="rtl">جنيه</span>\u200e580.00\u200e</span></span>';
  it("reads the old price when a currency span is nested inside", () => expect(parseAmazonDetails(nested).listPriceEgp).toBe(580));
  it("does not take the current price, which is not struck through", () => {
    const current = '<span class="a-price a-text-price apex-pricetopay-value" data-a-size="s"><span class="a-offscreen"></span><span aria-hidden="true" dir="ltr">559.00</span></span>';
    expect(parseAmazonDetails(current).listPriceEgp).toBeNull();
  });
});

import { parseAmazonSizes } from "./amazon-detail";

describe("parseAmazonSizes", () => {
  it("reads the size variation values", () => {
    expect(parseAmazonSizes(`"variationValues":{"color_name":["Red"],"size_name":["S","M","L","M"]}`)).toEqual(["S", "M", "L"]);
  });
  it("falls back to the size dropdown", () => {
    expect(parseAmazonSizes(`<option value="0,B0X" id="native_size_name_0">40</option><option id="native_size_name_1">41</option>`)).toEqual(["40", "41"]);
  });
  it("returns nothing when the product has no sizes", () => {
    expect(parseAmazonSizes("<html></html>")).toEqual([]);
  });
});

describe("parseAmazonSizes order and splitting", () => {
  it("sorts clothing sizes from small to large", () => {
    expect(parseAmazonSizes(`"variationValues":{"size_name":["XXL","3XL","M","L","XL","2XL","S"]}`)).toEqual(["S", "M", "L", "XL", "XXL", "2XL", "3XL"]));
  });
  it("splits a value that lists several sizes and fixes the case", () => {
    expect(parseAmazonSizes(`"variationValues":{"size_name":["S، M، L، Xl، Xxl"]}`)).toEqual(["S", "M", "L", "XL", "XXL"]);
  });
  it("sorts shoe numbers and keeps other labels after", () => {
    expect(parseAmazonSizes(`"variationValues":{"size_name":["One Size","42","40"]}`)).toEqual(["40", "42", "One Size"]);
  });
});
