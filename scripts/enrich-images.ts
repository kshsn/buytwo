// Replaces thumbnails with every high-resolution angle from each Amazon product page.
// Run from a PC Amazon does not block (the server is blocked), against the production DB through a tunnel:
//   LIMIT=20 npm run enrich-images      (LIMIT is optional; re-running skips finished products)
import path from "node:path";
import { withDetailFetcher } from "../src/importers/amazon-detail";
import { loadConfig } from "../src/lib/config";
import { getDb } from "../src/server/db";
import { enrichImages } from "../src/server/enrich-images";
import { storeImage } from "../src/server/images";

async function main() {
  const cfg = loadConfig();
  const dir = path.resolve(cfg.IMAGE_DIR);
  const limit = Number(process.env.LIMIT ?? 0) || undefined;
  const result = await withDetailFetcher((getDetail) =>
    enrichImages(getDb(), {
      getDetail,
      storeHq: (u) => storeImage(u, dir, fetch, { hq: true, minWidth: 800 }),
      delayMs: 1500,
      limit,
      log: console.log,
    }),
  );
  console.log("DONE", JSON.stringify(result));
  process.exit(result.aborted ? 2 : 0);
}
main().catch((e) => {
  console.error("FAILED", e instanceof Error ? e.message : e);
  process.exit(1);
});
