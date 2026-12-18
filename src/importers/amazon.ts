import { parseAmazonSearch } from "./amazon-parser";
import { makeListingImporter, type Category, type PageFetcher } from "./listing";

const search = (q: string) => `https://www.amazon.eg/-/ar/s?k=${encodeURIComponent(q)}`;

// Launch scope: about 500 items from Arabic women's and kids' searches.
export const amazonCategories: Category[] = [
  { url: search("فستان نسائي"), category: "women", maxItems: 100 },
  { url: search("عباية نسائية"), category: "women", maxItems: 100 },
  { url: search("حجاب وشالات نسائية"), category: "women", maxItems: 100 },
  { url: search("ملابس بناتي أطفال"), category: "kids", maxItems: 100 },
  { url: search("ملابس ولادي أطفال"), category: "kids", maxItems: 100 },
];

export function makeAmazonImporter(getHtml: PageFetcher, categories: Category[] = amazonCategories) {
  return makeListingImporter({
    source: "amazon", getHtml, categories, parse: parseAmazonSearch,
    pageUrl: (base, page) => (page === 1 ? base : `${base}&page=${page}`),
    readySelector: 'div[data-component-type="s-search-result"]',
    delayMs: 3000,
  });
}
