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
    const a = await storeImage("https://m.media-amazon.com/a.png", dir, f);
    const b = await storeImage("https://m.media-amazon.com/a.png", dir, f);
    expect(a).toBe(b);
    expect(a).toMatch(/^\/images\/.+\.webp$/);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("shares one download for parallel calls", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const f = vi.fn(async () => ok());
    await Promise.all([storeImage("https://m.media-amazon.com/p.png", dir, f), storeImage("https://m.media-amazon.com/p.png", dir, f)]);
    expect(f).toHaveBeenCalledTimes(1);
    expect((await readdir(dir)).length).toBe(1);
  });
  it("refuses non-https and unknown hosts without fetching", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const f = vi.fn(async () => ok());
    for (const u of ["http://m.media-amazon.com/a.png", "https://evil.test/a.png", "https://169.254.169.254/x", "not a url"]) {
      expect(await storeImage(u, dir, f)).toBeNull();
    }
    expect(f).not.toHaveBeenCalled();
  });
  it("rejects an oversized image", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const big = async () => new Response(new Uint8Array(1), { status: 200, headers: { "content-length": String(20 * 1024 * 1024) } });
    expect(await storeImage("https://m.media-amazon.com/big.png", dir, big)).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });
  it("returns null for empty url or 404 and leaves no file", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    expect(await storeImage("", dir)).toBeNull();
    expect(await storeImage("https://m.media-amazon.com/m.png", dir, async () => new Response("", { status: 404 }))).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });
  it("leaves no partial file when the download is interrupted", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const r = await storeImage("https://m.media-amazon.com/i.png", dir, async () => { throw new Error("net"); });
    expect(r).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });

  it("high quality: accepts a tall narrow photo whose longest side is long enough", async () => {
    const tall = await sharp({ create: { width: 600, height: 1200, channels: 3, background: "#080" } }).png().toBuffer();
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const r = await storeImage("https://m.media-amazon.com/tall.png", dir, async () => new Response(new Uint8Array(tall)), { hq: true, minLongSide: 1000 });
    expect(r).toMatch(/^\/images\/hq-[a-f0-9]{32}\.webp$/);
  });
  it("high quality: refuses a photo whose longest side is too short", async () => {
    const small = await sharp({ create: { width: 500, height: 700, channels: 3, background: "#800" } }).png().toBuffer();
    const dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
    const r = await storeImage("https://m.media-amazon.com/small.png", dir, async () => new Response(new Uint8Array(small)), { hq: true, minLongSide: 1000 });
    expect(r).toBeNull();
  });
});
