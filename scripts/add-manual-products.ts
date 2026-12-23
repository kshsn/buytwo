// Adds products from a shop we buy from by hand (Devoria). Needs a JSON list and the photos the shop allowed us to use:
//   npm run add-manual-products -- path/to/products.json
// products.json: [{ "code": "DV-001", "title": "...", "category": "men", "sizes": ["M","L"],
//                   "priceEgp": 699, "listPriceEgp": 1150, "images": ["photo1.jpg", "photo2.jpg"] }]
// Photo paths are relative to the JSON file. Running it again with the same codes updates those products.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "../src/lib/config";
import { getDb } from "../src/server/db";
import { addManualProducts, type ManualProductInput } from "../src/server/manual-product";

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("usage: npm run add-manual-products -- path/to/products.json");
  const base = path.dirname(path.resolve(file));
  const items = JSON.parse(await readFile(file, "utf8")) as ManualProductInput[];
  const withPaths = items.map((i) => ({ ...i, images: (i.images ?? []).map((f) => path.resolve(base, f)) }));
  const saved = await addManualProducts(getDb(), withPaths, path.resolve(loadConfig().IMAGE_DIR));
  for (const s of saved) console.log("OK", s.code, s.title);
  console.log("DONE", saved.length, "products");
  process.exit(0);
}
main().catch((e) => {
  console.error("FAILED", e instanceof Error ? e.message : e);
  process.exit(1);
});
