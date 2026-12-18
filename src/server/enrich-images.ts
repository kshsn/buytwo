import type { PrismaClient } from "@/generated/prisma/client";
import { parseAmazonGallery, type DetailHtml } from "@/importers/amazon-detail";

export type EnrichDeps = {
  getDetail: (asin: string) => Promise<DetailHtml>;
  storeHq: (url: string) => Promise<string | null>; // null = missing, broken or too small
  delayMs?: number;
  limit?: number;
  log?: (msg: string) => void;
};

export type EnrichResult = { enriched: number; hidden: number; failed: number; skipped: number; aborted: boolean };

const ABORT_AFTER_FAILS = 8; // in a row: the shop is probably blocking us
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isHq = (p: { images: string[] }) => p.images[0]?.startsWith("/images/hq-") ?? false;

// Replaces each visible Amazon product's thumbnail with every high-resolution angle from its own page.
// A product whose page loaded but has no sharp image is hidden. A page that did not load changes nothing.
export async function enrichImages(db: PrismaClient, deps: EnrichDeps): Promise<EnrichResult> {
  const r: EnrichResult = { enriched: 0, hidden: 0, failed: 0, skipped: 0, aborted: false };
  const rows = await db.product.findMany({ where: { source: "amazon", visible: true }, orderBy: { id: "asc" } });
  let streak = 0;
  let done = 0;
  for (const p of rows) {
    if (isHq(p)) { r.skipped++; continue; }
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
    if (stored.length === 0) {
      await db.product.update({ where: { id: p.id }, data: { visible: false } });
      r.hidden++;
    } else {
      await db.product.update({ where: { id: p.id }, data: { images: stored } });
      r.enriched++;
    }
    if (done % 25 === 0) deps.log?.(`enriched ${r.enriched}, hidden ${r.hidden}, failed ${r.failed}`);
    if (deps.delayMs) await sleep(deps.delayMs);
  }
  return r;
}
