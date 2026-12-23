import type { PrismaClient } from "@/generated/prisma/client";
import { parseAmazonDetails, parseAmazonSizes, parseAmazonGallery, type DetailHtml } from "@/importers/amazon-detail";
import { discountPercent } from "@/lib/discount";
import { evaluate } from "@/lib/filters";
import { minCleanPhotos } from "@/lib/suit-photos";

export type EnrichDeps = {
  getDetail: (asin: string) => Promise<DetailHtml>;
  storeHq: (url: string) => Promise<string | null>; // null = missing, broken or too small
  isClean: (publicPath: string) => Promise<boolean>; // false = size chart, infographic, text banner, blank
  blocked?: string[]; // blocked keywords: such products are never shown
  minClean?: number; // clean angles a product needs to be shown (default 2)
  delayMs?: number;
  limit?: number;
  category?: string; // only this category (e.g. "men")
  log?: (msg: string) => void;
};

export type EnrichResult = { enriched: number; revived: number; hidden: number; failed: number; skipped: number; aborted: boolean };

const ABORT_AFTER_FAILS = 8; // in a row: the shop is probably blocking us
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// For each Amazon product: opens its own page, keeps only the clean, sharp photos (every angle),
// and saves the rating, reviews, old price and description lines. A product with fewer than
// `minClean` clean photos is hidden. A product hidden earlier only because it had no sharp
// picture is shown again once it has them. A page that did not load changes nothing.
// Each product is done once (enrichedAt), so re-running continues where it stopped.
export async function enrichImages(db: PrismaClient, deps: EnrichDeps): Promise<EnrichResult> {
  const r: EnrichResult = { enriched: 0, revived: 0, hidden: 0, failed: 0, skipped: 0, aborted: false };
  const blocked = deps.blocked ?? [];
  const minClean = deps.minClean ?? 2;
  const rows = await db.product.findMany({ where: { source: "amazon", ...(deps.category ? { category: deps.category } : {}) }, orderBy: [{ visible: "desc" }, { id: "asc" }] });
  let streak = 0;
  let done = 0;
  for (const p of rows) {
    if (p.enrichedAt) { r.skipped++; continue; }
    // a hidden product is looked at again only when its picture was the sole reason (a thumbnail would publish it)
    if (!p.visible && !evaluate({ title: p.title, priceEgp: Number(p.priceEgp), images: p.images }, blocked).publish) { r.skipped++; continue; }
    if (deps.limit && done >= deps.limit) break;
    done++;
    const page = await deps.getDetail(p.sourceId);
    if (!page.loaded) {
      r.failed++;
      if (++streak >= ABORT_AFTER_FAILS) { r.aborted = true; break; }
      continue;
    }
    streak = 0;
    const stored = (await Promise.all(parseAmazonGallery(page.html).map((u) => deps.storeHq(u)))).filter((x): x is string => !!x);
    const clean: string[] = [];
    for (const s of stored) if (await deps.isClean(s)) clean.push(s);
    const publish = clean.length >= minCleanPhotos(p.category, p.title, minClean) && evaluate({ title: p.title, priceEgp: Number(p.priceEgp), images: clean }, blocked).publish;
    const d = parseAmazonDetails(page.html);
    const sizes = parseAmazonSizes(page.html);
    const details = {
      ...(sizes.length ? { sizes } : {}),
      rating: d.rating,
      reviewCount: d.reviewCount,
      listPriceEgp: d.listPriceEgp,
      discountPct: discountPercent(d.listPriceEgp, Number(p.priceEgp)),
      bullets: d.bullets,
      specs: d.specs.length ? d.specs : undefined,
      enrichedAt: new Date(),
    };
    if (!publish) {
      await db.product.update({ where: { id: p.id }, data: { ...details, visible: false } });
      if (p.visible) r.hidden++;
    } else {
      await db.product.update({ where: { id: p.id }, data: { ...details, images: clean, visible: true } });
      if (p.visible) r.enriched++; else r.revived++;
    }
    if (done % 25 === 0) deps.log?.(`enriched ${r.enriched}, revived ${r.revived}, hidden ${r.hidden}, failed ${r.failed}`);
    if (deps.delayMs) await sleep(deps.delayMs);
  }
  return r;
}
