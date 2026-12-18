import type { Importer, RawProduct } from "@/server/importer";

// url + optional selector that tells the browser the listing has rendered
export type PageFetcher = (url: string, readySelector?: string) => Promise<string>;

export type Category = { url: string; category: "women" | "kids"; maxItems: number };

export type ListingOptions = {
  source: string;
  getHtml: PageFetcher;
  parse: (html: string, category: string) => RawProduct[];
  categories: Category[];
  pageUrl: (base: string, page: number) => string;
  readySelector: string;
  delayMs?: number; // pause between pages, to be polite to the shop
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Walks each category page by page until it has enough items or a page adds nothing new.
export function makeListingImporter(o: ListingOptions): Importer {
  return {
    source: o.source,
    async fetchProducts() {
      const all: RawProduct[] = [];
      for (const c of o.categories) {
        const got: RawProduct[] = [];
        for (let page = 1; got.length < c.maxItems && page <= 10; page++) {
          if (page > 1 && o.delayMs) await sleep(o.delayMs);
          const html = await o.getHtml(o.pageUrl(c.url, page), o.readySelector);
          const items = o.parse(html, c.category).filter((i) => !got.some((g) => g.sourceId === i.sourceId));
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
