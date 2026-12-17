import type { Importer, RawProduct } from "@/server/importer";
import { parseNoonListing } from "./noon-parser";

export type NoonCategory = { url: string; category: "women" | "kids"; maxItems: number };

// Launch scope: about 500 items. Edit here (or move to config) to widen the range.
export const noonCategories: NoonCategory[] = [
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/clothing-16021/dresses-17612/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/women-31229/accessories-16273/scarves-and-wraps-18859/", category: "women", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/girls-31223/", category: "kids", maxItems: 100 },
  { url: "https://www.noon.com/egypt-ar/fashion/boys-31221/", category: "kids", maxItems: 100 },
];

export type PageFetcher = (url: string) => Promise<string>;

export function makeNoonImporter(getHtml: PageFetcher, categories: NoonCategory[] = noonCategories): Importer {
  return {
    source: "noon",
    async fetchProducts() {
      const all: RawProduct[] = [];
      for (const c of categories) {
        const got: RawProduct[] = [];
        for (let page = 1; got.length < c.maxItems && page <= 10; page++) {
          const html = await getHtml(page === 1 ? c.url : `${c.url}?page=${page}`);
          const items = parseNoonListing(html, c.category).filter((i) => !got.some((g) => g.sourceId === i.sourceId));
          if (items.length === 0) break;
          got.push(...items);
        }
        all.push(...got.slice(0, c.maxItems));
      }
      // the same product can appear in two categories: keep one
      return [...new Map(all.map((i) => [i.sourceId, i])).values()];
    },
  };
}
