// For each Amazon product: keeps only clean, sharp photos (every angle; no size charts or infographics),
// and saves rating, reviews, old price and description lines. Products with fewer than 2 clean angles are hidden.
// Run from a PC Amazon does not block (the server is blocked), against the production DB through a tunnel:
//   LIMIT=20 npm run enrich-images      (LIMIT is optional; re-running skips finished products)
import path from "node:path";
import { withDetailFetcher } from "../src/importers/amazon-detail";
import { loadConfig } from "../src/lib/config";
import { parseKeywords } from "../src/lib/filters";
import { judgePhoto } from "../src/lib/image-quality";
import { getDb } from "../src/server/db";
import { enrichImages } from "../src/server/enrich-images";
import { storeImage } from "../src/server/images";
import { createOcr } from "../src/server/ocr";

async function main() {
  const cfg = loadConfig();
  const dir = path.resolve(cfg.IMAGE_DIR);
  const limit = Number(process.env.LIMIT ?? 0) || undefined;
  const reader = await createOcr(path.join(dir, "..", ".ocr-cache"));
  try {
    const result = await withDetailFetcher((getDetail) =>
      enrichImages(getDb(), {
        getDetail,
        storeHq: (u) => storeImage(u, dir, fetch, { hq: true, minLongSide: 1000 }),
        isClean: async (p) => (await judgePhoto(path.join(dir, path.basename(p)), reader.ocr)).ok,
        blocked: parseKeywords(cfg.BLOCKED_KEYWORDS),
        delayMs: 1500,
        limit,
        category: process.env.CATEGORY || undefined,
        log: console.log,
      }),
    );
    console.log("DONE", JSON.stringify(result));
    process.exit(result.aborted ? 2 : 0);
  } finally {
    await reader.close();
  }
}
main().catch((e) => {
  console.error("FAILED", e instanceof Error ? e.message : e);
  process.exit(1);
});
