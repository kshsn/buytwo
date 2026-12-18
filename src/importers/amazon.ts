import { CATEGORIES } from "@/lib/categories";
import { parseAmazonSearch } from "./amazon-parser";
import { makeListingImporter, type Category, type PageFetcher } from "./listing";

const search = (q: string) => `https://www.amazon.eg/-/ar/s?k=${encodeURIComponent(q)}`;

// Every shop category, from src/lib/categories.ts.
export const amazonCategories: Category[] = CATEGORIES.flatMap((c) =>
  c.searches.map((s) => ({ url: search(s.q), category: c.slug, maxItems: s.max })),
);

export function makeAmazonImporter(getHtml: PageFetcher, categories: Category[] = amazonCategories) {
  return makeListingImporter({
    source: "amazon", getHtml, categories, parse: parseAmazonSearch,
    pageUrl: (base, page) => (page === 1 ? base : `${base}&page=${page}`),
    readySelector: 'div[data-component-type="s-search-result"]',
    delayMs: 3000,
  });
}
