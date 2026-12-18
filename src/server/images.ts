import { createHash } from "node:crypto";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

type Fetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;

const ALLOWED_HOSTS = [/(^|\.)media-amazon\.com$/, /(^|\.)nooncdn\.com$/];
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 20_000;

function allowed(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

// Normal copies are 1200 px wide. High-quality copies (product galleries) are 1600 px, sharper,
// named "hq-<hash>.webp", and refused when its longest side is shorter than minLongSide
// (tall portrait photos are sharp even when they are narrow).
export type StoreOptions = { hq?: boolean; minLongSide?: number };

const inflight = new Map<string, Promise<string>>();

// Copies a source image to our own disk as webp. Returns the public path
// (served by nginx), or null when the source is missing or broken.
// The same URL is only downloaded once; parallel calls share one download.
export async function storeImage(
  url: string,
  dir: string,
  fetcher: Fetcher = fetch,
  opts: StoreOptions = {},
): Promise<string | null> {
  if (!url || !allowed(url)) return null; // https and known shop image hosts only
  const name = (opts.hq ? "hq-" : "") + createHash("sha256").update(url).digest("hex").slice(0, 32) + ".webp";
  const target = path.join(dir, name);
  const publicPath = `/images/${name}`;

  try {
    await stat(target);
    return publicPath; // already copied earlier
  } catch {
    /* not stored yet */
  }

  let job = inflight.get(target);
  if (!job) {
    job = (async () => {
      const res = await fetcher(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`image download failed: ${res.status}`);
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > MAX_BYTES) throw new Error("image too large");
      const input = Buffer.from(await res.arrayBuffer());
      if (input.length > MAX_BYTES) throw new Error("image too large");
      const img = sharp(input, { limitInputPixels: 40_000_000 });
      if (opts.minLongSide) {
        const m = await img.metadata();
        if (Math.max(m.width ?? 0, m.height ?? 0) < opts.minLongSide) throw new Error("image too small");
      }
      const output = await img.resize({ width: opts.hq ? 1600 : 1200, height: opts.hq ? 1600 : undefined, fit: "inside", withoutEnlargement: true }).webp({ quality: opts.hq ? 88 : 80 }).toBuffer();
      await mkdir(dir, { recursive: true });
      const tmp = `${target}.${process.pid}.tmp`;
      try {
        await writeFile(tmp, output);
        await rename(tmp, target); // no partial file ever appears at target
      } finally {
        await rm(tmp, { force: true });
      }
      return publicPath;
    })().finally(() => inflight.delete(target));
    inflight.set(target, job);
  }
  try {
    return await job;
  } catch {
    return null; // caller flags the product as missing an image
  }
}
