import type { PrismaClient } from "@/generated/prisma/client";
import { parseAmazonGallery, type DetailHtml } from "@/importers/amazon-detail";
import { evaluate } from "@/lib/filters";

export type EnrichDeps = {
  getDetail: (asin: string) => Promise<DetailHtml>;
  storeHq: (url: string) => Promise<string | null>; // null = missing, broken or too small
  blocked?: string[]; // blocked keywords: such products are never shown
  delayMs?: number;
  limit?: number;
  log?: (msg: string) => void;
};

export type EnrichResult = { enriched: number; revived: number; hidden: number; failed: number; skipped: number; aborted: boolean };

const ABORT_AFTER_FAILS = 8; // in a row: the shop is probably blocking us
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isHq = (p: { images: string[] }) => p.images[0]?.startsWith("/images/hq-") ?? false;

// Replaces each Amazon product's thumbnail with every high-resolution angle from its own page.
// A visible product whose page loaded but has no sharp image is hidden; a product wrongly hidden for
// that reason earlier is shown again once it has sharp images. A page that did not load changes nothing.
export async function enrichImages(db: PrismaClient, deps: EnrichDeps): Promise<EnrichResult> {
  const r: EnrichResult = { enriched: 0, revived: 0, hidden: 0, failed: 0, skipped: 0, aborted: false };
  const blocked = deps.blocked ?? [];
  const rows = await db.product.findMany({ where: { source: "amazon" }, orderBy: [{ visible: "desc" }, { id: "asc" }] });
  let streak = 0;
  let done = 0;
  for (const p of rows) {
    if (isHq(p)) { r.skipped++; continue; }
    // hidden products are looked at again only when the picture was the sole reason (a thumbnail would publish them)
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
    const publish = stored.length > 0 && evaluate({ title: p.title, priceEgp: Number(p.priceEgp), images: stored }, blocked).publish;
    if (!publish) {
      if (p.visible) { await db.product.update({ where: { id: p.id }, data: { visible: false } }); r.hidden++; }
    } else {
      await db.product.update({ where: { id: p.id }, data: { images: stored, visible: true } });
      if (p.visible) r.enriched++; else r.revived++;
    }
    if (done % 25 === 0) deps.log?.(`enriched ${r.enriched}, hidden ${r.hidden}, failed ${r.failed}`);
    if (deps.delayMs) await sleep(deps.delayMs);
  }
  return r;
}
