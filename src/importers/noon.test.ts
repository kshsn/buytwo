import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeNoonImporter } from "./noon";

const html = readFileSync(path.resolve(process.cwd(), "src/importers/fixtures/noon-cards.html"), "utf8");
const cat = { url: "https://x.test/c/", category: "women" as const, maxItems: 100 };

describe("noon importer", () => {
  it("walks pages until one adds nothing new and de-duplicates", async () => {
    const calls: string[] = [];
    const imp = makeNoonImporter(async (u) => { calls.push(u); return u.endsWith("?page=2") ? html : u.endsWith("?page=3") ? "<html></html>" : html; }, [cat]);
    const items = await imp.fetchProducts();
    expect(items).toHaveLength(3);
    // page 2 only repeats page 1, so the walk stops there
    expect(calls).toEqual(["https://x.test/c/", "https://x.test/c/?page=2"]);
  });
  it("respects maxItems", async () => {
    const imp = makeNoonImporter(async () => html, [{ ...cat, maxItems: 2 }]);
    expect(await imp.fetchProducts()).toHaveLength(2);
  });
  it("propagates network failure so the runner keeps last good data", async () => {
    const imp = makeNoonImporter(async () => { throw new Error("net"); }, [cat]);
    await expect(imp.fetchProducts()).rejects.toThrow("net");
  });
});
