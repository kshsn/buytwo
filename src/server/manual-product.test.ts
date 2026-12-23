import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addManualProducts, MANUAL_SOURCE, storeLocalImage } from "./manual-product";
import { createTestDb } from "./test-db";

let ctx: Awaited<ReturnType<typeof createTestDb>>;
let work: string;
let photo: string;
beforeAll(async () => {
  ctx = await createTestDb();
  work = await mkdtemp(path.join(os.tmpdir(), "manual-"));
  photo = path.join(work, "suit.png");
  await writeFile(photo, await sharp({ create: { width: 2400, height: 3000, channels: 3, background: "#808080" } }).png().toBuffer());
});
afterAll(async () => {
  await ctx.close();
  await rm(work, { recursive: true, force: true });
});

const item = (over: object = {}) => ({
  code: "DV-001", title: "طقم كاجوال", category: "men", sizes: ["M", "L"],
  priceEgp: 699, listPriceEgp: 1150, images: [photo], ...over,
});

describe("storeLocalImage", () => {
  it("saves a webp no wider than 1600px under an hq- name the image route accepts", async () => {
    const dir = path.join(work, "images");
    const p = await storeLocalImage(photo, dir);
    expect(p).toMatch(/^\/images\/hq-[a-f0-9]{32}\.webp$/);
    const meta = await sharp(path.join(dir, path.basename(p))).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBeLessThanOrEqual(1600);
  });
  it("stores the same photo once", async () => {
    const dir = path.join(work, "images-twice");
    expect(await storeLocalImage(photo, dir)).toBe(await storeLocalImage(photo, dir));
    expect(await readdir(dir)).toHaveLength(1);
  });
});

describe("addManualProducts", () => {
  it("adds a visible product with the shop's price, old price and discount", async () => {
    const [saved] = await addManualProducts(ctx.db, [item()], path.join(work, "img-a"));
    const p = await ctx.db.product.findUniqueOrThrow({ where: { id: saved.id } });
    expect(p.source).toBe(MANUAL_SOURCE);
    expect(p.visible).toBe(true);
    expect(Number(p.priceEgp)).toBe(699);
    expect(Number(p.listPriceEgp)).toBe(1150);
    expect(p.discountPct).toBe(39);
    expect(p.images[0]).toMatch(/^\/images\/hq-/);
  });
  it("updates the same code instead of adding a second product", async () => {
    await addManualProducts(ctx.db, [item({ code: "DV-002", priceEgp: 500, listPriceEgp: undefined })], path.join(work, "img-b"));
    await addManualProducts(ctx.db, [item({ code: "DV-002", priceEgp: 450, listPriceEgp: undefined })], path.join(work, "img-b"));
    const rows = await ctx.db.product.findMany({ where: { source: MANUAL_SOURCE, sourceId: "DV-002" } });
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].priceEgp)).toBe(450);
    expect(rows[0].discountPct).toBeNull();
  });
  it("refuses the whole batch when one row has an unknown category", async () => {
    await expect(
      addManualProducts(ctx.db, [item({ code: "DV-003" }), item({ code: "DV-004", category: "nope" })], path.join(work, "img-c")),
    ).rejects.toThrow();
    expect(await ctx.db.product.count({ where: { sourceId: { in: ["DV-003", "DV-004"] } } })).toBe(0);
  });
});
