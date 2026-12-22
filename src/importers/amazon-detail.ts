import { chromium, type Browser } from "playwright";

const MAX_IMAGES = 12;

// Image id inside an Amazon image URL: .../images/I/<id>._AC_SL1248_.jpg
const imageId = (url: string) => /\/images\/I\/([^._/]+)/.exec(url)?.[1] ?? url;

// Reads the gallery of an Amazon product page: every angle, biggest version, no duplicates.
export function parseAmazonGallery(html: string): string[] {
  const grab = (key: string) => [...html.matchAll(new RegExp(`"${key}":"(https:[^"]+)"`, "g"))].map((m) => m[1].replace(/\\\//g, "/"));
  const found = [...grab("hiRes"), ...grab("large")];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of found) {
    const id = imageId(url);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(url);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

export type DetailHtml = { loaded: boolean; html: string };

// Opens product pages one at a time in headless Chromium. loaded=false means the page
// did not render (timeout, block page), which is different from "rendered, no images".
export async function withDetailFetcher<T>(run: (get: (asin: string) => Promise<DetailHtml>) => Promise<T>): Promise<T> {
  const browser: Browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ locale: "ar-EG" });
    const get = async (asin: string): Promise<DetailHtml> => {
      const page = await context.newPage();
      try {
        await page.goto(`https://www.amazon.eg/dp/${encodeURIComponent(asin)}`, { waitUntil: "domcontentloaded", timeout: 45_000 });
        await page.waitForSelector("#productTitle", { timeout: 20_000 });
        return { loaded: true, html: await page.content() };
      } catch {
        return { loaded: false, html: "" };
      } finally {
        await page.close();
      }
    };
    return await run(get);
  } finally {
    await browser.close();
  }
}

// Clothing letter sizes from smallest to largest; numbers sort by value; anything else keeps its page order after them.
const rank = (v: string): number => {
  const n = /^(\d+)\s*(?:XL|X)$/.exec(v);
  if (n) return 100 + Number(n[1]);
  const x = /^(X{1,5})(S|L)$/.exec(v);
  if (x) return x[2] === "S" ? 20 - x[1].length : 30 + x[1].length;
  const i = ["S", "M", "L", "XL"].indexOf(v);
  if (i >= 0) return 20 + i;
  if (/^\d+(?:\.\d+)?$/.test(v)) return 1000 + Number(v);
  return 5000;
};
const LETTER_SIZE = /^(?:\d*\s*X{0,5}[SML]|\d+\s*XL?)$/i;

// The size choices of an Amazon product page (the size_name variation): one entry per size
// (a value like "S، M، L" is split), letter sizes upper-cased and sorted small to large, no duplicates.
export function parseAmazonSizes(html: string): string[] {
  const found: string[] = [];
  const add = (raw: string) => {
    for (const part of decode(raw.replace(/<[^>]+>/g, " ")).split(/\s*[،,]\s*/)) {
      const t = part.trim();
      const v = LETTER_SIZE.test(t) ? t.replace(/\s+/g, "").toUpperCase() : t;
      if (v && v.length <= 30 && !found.includes(v) && found.length < 20) found.push(v);
    }
  };
  const json = /"variationValues"\s*:\s*\{[^}]*?"size_name"\s*:\s*\[([^\]]*)\]/.exec(html)?.[1];
  if (json) for (const m of json.matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(m[1].replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))));
  if (found.length === 0) for (const m of html.matchAll(/<option[^>]*id="native_size_name_\d+"[^>]*>([\s\S]*?)<\/option>/g)) add(m[1]);
  return found.map((v, i) => ({ v, i })).sort((p, q) => rank(p.v) - rank(q.v) || p.i - q.i).map((e) => e.v);
}

export type DetailData = {
  rating: number | null; // 0-5
  reviewCount: number | null;
  listPriceEgp: number | null; // the old (struck-through) price, when there is one
  bullets: string[]; // "about this item" lines
  specs: { label: string; value: string }[]; // material, colour, ...
};

const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[٫]/g, ".").replace(/[٬,]/g, "");

// Reads rating, reviews, old price, description lines and specs from an Amazon product page.
export function parseAmazonDetails(html: string): DetailData {
  const ratingText = /id="acrPopover"[^>]*title="([^"]+)"/.exec(html)?.[1];
  const ratingNum = ratingText ? Number(latin(ratingText).match(/\d+(?:\.\d+)?/)?.[0]) : NaN;
  const rating = Number.isFinite(ratingNum) && ratingNum > 0 && ratingNum <= 5 ? ratingNum : null;

  const reviewText = /id="acrCustomerReviewText"[^>]*>\s*\(?\s*([\d٠-٩.,٬]+)/.exec(html)?.[1];
  const reviewNum = reviewText ? Number(latin(reviewText)) : NaN;
  const reviewCount = Number.isFinite(reviewNum) && reviewNum >= 0 ? Math.round(reviewNum) : null;

  // the struck-through old price; Amazon nests a currency <span> inside the offscreen text
  const listText = /data-a-strike="true"[^>]*>\s*<span class="a-offscreen">([\s\S]*?)<\/span>(?=\s*(?:<span aria-hidden|<\/span>))/.exec(html)?.[1];
  const listNum = listText ? Number(latin(decode(listText.replace(/<[^>]+>/g, " "))).replace(/[^\d.]/g, "")) : NaN;
  const listPriceEgp = Number.isFinite(listNum) && listNum > 0 ? listNum : null;

  const start = html.indexOf('id="productFactsDesktopExpander"');
  const block = start >= 0 ? html.slice(start, start + 20000) : "";
  const specs: DetailData["specs"] = [];
  const specRe = /a-col-left"[^>]*>\s*<span[^>]*>\s*<span class="a-color-base">([^<]*)<\/span>[\s\S]*?a-col-right"[^>]*>\s*<span[^>]*>\s*<span class="a-color-base">([^<]*)<\/span>/g;
  for (const m of block.matchAll(specRe)) {
    const label = decode(m[1]), value = decode(m[2]);
    if (label && value && specs.length < 12) specs.push({ label, value });
  }
  const bullets: string[] = [];
  const ul = /<ul class="a-unordered-list a-vertical a-spacing-small">([\s\S]*?)<\/ul>/.exec(block)?.[1] ?? "";
  for (const m of ul.matchAll(/<span class="a-list-item[^"]*">([\s\S]*?)<\/span>/g)) {
    const t = decode(m[1].replace(/<[^>]+>/g, " "));
    if (t.length >= 3 && bullets.length < 10) bullets.push(t);
  }
  return { rating, reviewCount, listPriceEgp, bullets, specs };
}
