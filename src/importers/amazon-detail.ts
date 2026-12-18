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
