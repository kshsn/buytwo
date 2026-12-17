import { mkdtemp, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { storeImage } from "./images";

let png: Buffer;
beforeAll(async () => {
  png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#c00" } }).png().toBuffer();
});
const ok = () => new Response(new Uint8Array(png), { status: 200 });

describe("storeImage", () => {
  it("copies once and does not re-download", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const f = vi.fn(async () => ok());
    const a = await storeImage("https://x.test/a.png", dir, f);
    const b = await storeImage("https://x.test/a.png", dir, f);
    expect(a).toBe(b);
    expect(a).toMatch(/^\/images\/.+\.webp$/);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("shares one download for parallel calls", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const f = vi.fn(async () => ok());
    await Promise.all([storeImage("https://x.test/p.png", dir, f), storeImage("https://x.test/p.png", dir, f)]);
    expect(f).toHaveBeenCalledTimes(1);
    expect((await readdir(dir)).length).toBe(1);
  });
  it("returns null for empty url or 404 and leaves no file", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    expect(await storeImage("", dir)).toBeNull();
    expect(await storeImage("https://x.test/m.png", dir, async () => new Response("", { status: 404 }))).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });
  it("leaves no partial file when the download is interrupted", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const r = await storeImage("https://x.test/i.png", dir, async () => { throw new Error("net"); });
    expect(r).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });
});
