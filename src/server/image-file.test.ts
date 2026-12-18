import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { readStoredImage } from "./image-file";

let dir: string;
const good = "a".repeat(32) + ".webp";

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "img-"));
  await writeFile(path.join(dir, good), "data");
  await writeFile(path.join(dir, "secret.txt"), "secret");
});

describe("readStoredImage", () => {
  it("returns a stored image", async () => {
    expect((await readStoredImage(dir, good))?.toString()).toBe("data");
  });
  it("returns null for a missing image", async () => {
    expect(await readStoredImage(dir, "b".repeat(32) + ".webp")).toBeNull();
  });
  it("returns a high-quality image named hq-<hash>", async () => {
    await writeFile(path.join(dir, "hq-" + good), "big");
    expect((await readStoredImage(dir, "hq-" + good))?.toString()).toBe("big");
  });
  it("refuses path traversal", async () => {
    expect(await readStoredImage(dir, "../" + good)).toBeNull();
  });
  it("refuses names that are not 32 hex characters and .webp", async () => {
    expect(await readStoredImage(dir, "secret.txt")).toBeNull();
  });
});
