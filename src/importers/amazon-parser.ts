import type { RawProduct } from "@/server/importer";

const CARD_START = /(?=<div\b[^>]*data-component-type="s-search-result")/;

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim(); // &amp; last: no double decoding
}

// "‏420.00&nbsp;جنيه" -> 420 ; "1,299.00" -> 1299
export function parseEgp(text: string | undefined): number | null {
  if (!text) return null;
  const m = /([\d][\d,]*(?:\.\d+)?)/.exec(decode(text).replace(/[‎‏]/g, ""));
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Reads product cards from an Amazon Egypt (Arabic) search page.
export function parseAmazonSearch(html: string, category: string): RawProduct[] {
  const out: RawProduct[] = [];
  const seen = new Set<string>();
  for (const card of html.split(CARD_START)) {
    const asin = /data-asin="([A-Z0-9]{10})"/.exec(card)?.[1];
    if (!asin || seen.has(asin) || !card.includes("s-search-result")) continue;
    seen.add(asin);

    const title =
      /<h2\b[^>]*aria-label="([^"]*)"/.exec(card)?.[1] ??
      /<img[^>]*class="s-image"[^>]*alt="([^"]*)"/.exec(card)?.[1] ??
      "";
    // the first price element is the current price; "كان: ..." is the old one
    const price = parseEgp(/class="a-offscreen">([^<]*)</.exec(card)?.[1]);
    const src = /class="s-image"[^>]*src="([^"]+)"/.exec(card)?.[1];
    const images = src ? [decode(src).replace(/_AC_UL\d+_/, "_AC_UL800_")] : [];

    out.push({
      sourceId: asin,
      title: decode(title),
      category,
      images,
      sizes: [], // sizes live on the product page
      priceEgp: price,
      stock: 1, // listed means purchasable; exact stock is on the product page
      sourceUrl: `https://www.amazon.eg/dp/${asin}`,
    });
  }
  return out;
}
