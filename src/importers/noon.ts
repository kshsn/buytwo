import { makeListingImporter, type Category, type PageFetcher } from "./listing";
import { parseNoonListing } from "./noon-parser";

export type NoonCategory = Category;
export type { PageFetcher };

// NOTE: Noon currently resets connections from automated browsers, so this
// importer is built and tested on real card HTML but cannot fetch live yet.
export const noonCategories: NoonCategory[] = [
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/clothing-16021/dresses-17612/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/accessories-16273/scarves-and-wraps-18859/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/girls-31223/", category: "kids", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/boys-31221/", category: "kids", maxItems: 100 },
];

export function makeNoonImporter(getHtml: PageFetcher, categories: NoonCategory[] = noonCategories) {
  return makeListingImporter({
    source: "noon", getHtml, categories, parse: parseNoonListing,
    pageUrl: (base, page) => (page === 1 ? base : `${base}?page=${page}`),
    readySelector: 'a[href*="/p/"]',
  });
}
