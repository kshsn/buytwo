import type { PrismaClient } from "@/generated/prisma/client";
import { evaluate } from "@/lib/filters";
import type { Alert } from "./alerts";
import { upsertProduct } from "./catalog";

export type RawProduct = {
  sourceId: string;
  title: string;
  category: string;
  images: string[]; // source URLs
  sizes: string[];
  priceEgp: number | null;
  stock: number;
  sourceUrl?: string;
};

export interface Importer {
  source: string;
  fetchProducts(): Promise<RawProduct[]>;
}

export type ImportDeps = {
  alert: Alert;
  storeImage: (url: string) => Promise<string | null>;
  blocked: string[];
  now?: () => Date;
};

export type ImportResult =
  | { status: "skipped" }
  | { status: "ok"; imported: number; skipped: number }
  | { status: "failed"; error: string };

const STALE_RUN_MS = 2 * 60 * 60 * 1000;

export async function runImport(db: PrismaClient, importer: Importer, deps: ImportDeps): Promise<ImportResult> {
  const now = deps.now?.() ?? new Date();
  const running = await db.importRun.findFirst({
    where: {
      source: importer.source, kind: "import", status: "running",
      startedAt: { gt: new Date(now.getTime() - STALE_RUN_MS) },
    },
  });
  if (running) return { status: "skipped" };

  const run = await db.importRun.create({ data: { source: importer.source, status: "running", startedAt: now } });
  try {
    const items = await importer.fetchProducts();
    if (items.length === 0) throw new Error("source returned an empty list; nothing was changed");

    let imported = 0;
    let skipped = 0;
    const reasons = new Map<string, number>();
    for (const item of items) {
      if (!item.priceEgp || item.priceEgp <= 0) { skipped++; reasons.set("no price", (reasons.get("no price") ?? 0) + 1); continue; }
      const copied = (await Promise.all(item.images.map((u) => deps.storeImage(u)))).filter((p): p is string => !!p);
      const verdict = evaluate({ title: item.title, priceEgp: item.priceEgp, images: copied }, deps.blocked);
      if (!verdict.publish) reasons.set(verdict.reason, (reasons.get(verdict.reason) ?? 0) + 1);
      try {
        await upsertProduct(db, {
          source: importer.source, sourceId: item.sourceId, title: item.title || "-",
          category: item.category, images: copied, sizes: item.sizes, priceEgp: item.priceEgp,
          stock: item.stock, sourceUrl: item.sourceUrl, visible: verdict.publish,
        });
        imported++;
        if (!verdict.publish) skipped++;
      } catch {
        skipped++;
      }
    }
    // Products that vanished from the source are hidden. Guard: only when the
    // run saw at least half of what is live, so a half-loaded page cannot wipe the shop.
    const present = new Set(items.map((i) => i.sourceId));
    const live = await db.product.findMany({ where: { source: importer.source, visible: true }, select: { id: true, sourceId: true } });
    if (live.length > 0 && items.length >= live.length * 0.5) {
      const gone = live.filter((p) => !present.has(p.sourceId)).map((p) => p.id);
      if (gone.length) await db.product.updateMany({ where: { id: { in: gone } }, data: { visible: false } });
    }
    if (reasons.size) console.info(`[import ${importer.source}] not published:`, Object.fromEntries(reasons));
    await db.importRun.update({ where: { id: run.id }, data: { status: "ok", finishedAt: new Date(), imported, skipped } });
    return { status: "ok", imported, skipped };
  } catch (e) {
    const error = ((e instanceof Error && e.message) || "import failed (no error message)").slice(0, 500);
    const prior = await db.importRun.findMany({
      where: { source: importer.source, kind: "import", id: { not: run.id }, status: { in: ["ok", "failed"] } },
      orderBy: { startedAt: "desc" }, take: 2,
    });
    const repeated = prior.length === 2 && prior.every((r) => r.status === "failed");
    await db.importRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), error, repeated } });
    try {
      await deps.alert(`${repeated ? "REPEATED failure: " : "Import failed: "}${importer.source}`, `${importer.source}: ${error}`);
    } catch (alertError) {
      console.error("alert could not be sent", alertError); // failure is still stored in import_runs
    }
    return { status: "failed", error };
  }
}
