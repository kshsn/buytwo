import { createHash } from "node:crypto";
import { mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

type Fetcher = (url: string) => Promise<Response>;

const inflight = new Map<string, Promise<string>>();

// Copies a source image to our own disk as webp. Returns the public path
// (served by nginx), or null when the source is missing or broken.
// The same URL is only downloaded once; parallel calls share one download.
export async function storeImage(
  url: string,
  dir: string,
  fetcher: Fetcher = fetch,
): Promise<string | null> {
  if (!url) return null;
  const name = createHash("sha256").update(url).digest("hex").slice(0, 32) + ".webp";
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
      const res = await fetcher(url);
      if (!res.ok) throw new Error(`image download failed: ${res.status}`);
      const input = Buffer.from(await res.arrayBuffer());
      const output = await sharp(input).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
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
