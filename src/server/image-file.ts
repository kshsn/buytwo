import { readFile } from "node:fs/promises";
import path from "node:path";

// Only files this app wrote: 32 hex characters + .webp (optionally prefixed hq-). Anything else (paths, dots, other types) is refused.
const NAME = /^(hq-)?[a-f0-9]{32}\.webp$/;

export async function readStoredImage(dir: string, file: string): Promise<Buffer | null> {
  if (!NAME.test(file)) return null;
  try {
    return await readFile(path.join(path.resolve(dir), file));
  } catch {
    return null;
  }
}
