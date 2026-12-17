import type { RawProduct } from "@/server/importer";

const ANCHOR = /<a\b[^>]*?href="([^"]*\/p\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
const SKU = /\/(Z[0-9A-Z]{10,}Z)\/p\//;

function decode(s: string): string {
  return s
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim(); // &amp; last: no double decoding
}

// Reads product cards from a Noon Egypt (Arabic) listing page.
// Two card layouts exist; the parser keys on stable parts (SKU in the link,
// the title attribute, the amount element, product images on nooncdn).
export function parseNoonListing(html: string, category: string): RawProduct[] {
  const out: RawProduct[] = [];
  const seen = new Set<string>();
  for (const m of html.matchAll(ANCHOR)) {
    const href = decode(m[1]);
    const sku = SKU.exec(href)?.[1];
    if (!sku || seen.has(sku)) continue;
    seen.add(sku);
    const body = m[2];

    const title =
      /data-qa="plp-product-box-name"[^>]*title="([^"]*)"/.exec(body)?.[1] ??
      /class="_title_[^"]*"[^>]*title="([^"]*)"/.exec(body)?.[1] ??
      /<img[^>]*alt="([^"]*)"[^>]*src="[^"]*\/p\/pzsku/.exec(body)?.[1] ??
      "";

    const amount =
      /class="_preciseAmount_[^"]*">([\d.,]+)</.exec(body)?.[1] ??
      /class="_amount_[^"]*">([\d.,]+)</.exec(body)?.[1];
    const price = amount ? Number(amount.replace(/,/g, "")) : null;

    const images: string[] = [];
    for (const im of body.matchAll(/<img\b[^>]*?src="(https:\/\/f\.nooncdn\.com\/p\/[^"]+)"/g)) {
      const u = decode(im[1]).replace(/\?width=\d+$/, "");
      if (!images.includes(u)) images.push(u);
    }

    out.push({
      sourceId: sku,
      title: decode(title),
      category,
      images,
      sizes: [], // sizes live on the product page; listing cards do not show them
      priceEgp: price !== null && Number.isFinite(price) ? price : null,
      stock: 1, // listed means purchasable; exact stock is on the product page
      sourceUrl: `https://www.noon.com${href.split("?")[0]}`,
    });
  }
  return out;
}
