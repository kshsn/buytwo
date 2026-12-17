import { chromium, type Browser } from "playwright";
import type { PageFetcher } from "./listing";

// Opens pages in headless Chromium (Noon renders its cards with JavaScript).
export async function withBrowserFetcher<T>(run: (get: PageFetcher) => Promise<T>): Promise<T> {
  const browser: Browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ locale: "ar-EG" });
    const get: PageFetcher = async (url, readySelector = "body") => {
      const page = await context.newPage();
      try {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
        await page.waitForSelector(readySelector, { timeout: 30_000 });
        for (let i = 0; i < 6; i++) {
          await page.mouse.wheel(0, 2500); // lazy-loaded cards
          await page.waitForTimeout(500);
        }
        return await page.content();
      } finally {
        await page.close();
      }
    };
    return await run(get);
  } finally {
    await browser.close();
  }
}
