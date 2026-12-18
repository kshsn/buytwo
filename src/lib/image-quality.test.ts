import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { judgePhoto } from "./image-quality";

const blank = () => sharp({ create: { width: 300, height: 300, channels: 3, background: "#f4f4f4" } }).png().toBuffer();

// many tiny black/white stripes everywhere = very busy, like a page of text
async function busyPicture() {
  const stripes = Buffer.alloc(300 * 300 * 3);
  for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) {
    const v = (x + y) % 4 < 2 ? 0 : 255;
    stripes.fill(v, (y * 300 + x) * 3, (y * 300 + x) * 3 + 3);
  }
  return sharp(stripes, { raw: { width: 300, height: 300, channels: 3 } }).png().toBuffer();
}

async function smoothPhoto() {
  const px = Buffer.alloc(300 * 300 * 3);
  for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) {
    const o = (y * 300 + x) * 3;
    px[o] = (x * 255) / 300; px[o + 1] = (y * 255) / 300; px[o + 2] = 120;
  }
  return sharp(px, { raw: { width: 300, height: 300, channels: 3 } }).png().toBuffer();
}

describe("judgePhoto", () => {
  it("accepts a smooth photo without reading any words", async () => {
    const ocr = vi.fn(async () => ({ tokens: 99, confidence: 99 }));
    const r = await judgePhoto(await smoothPhoto(), ocr);
    expect([r.ok, ocr.mock.calls.length]).toEqual([true, 0]);
  });
  it("rejects a blank picture", async () => {
    expect((await judgePhoto(await blank())).reason).toBe("blank");
  });
  it("rejects a busy picture that reads as a lot of words (size chart, infographic)", async () => {
    const r = await judgePhoto(await busyPicture(), async () => ({ tokens: 30, confidence: 80 }));
    expect([r.ok, r.reason]).toEqual([false, "text"]);
  });
  it("accepts a busy picture when the few words are unsure noise (patterned clothing)", async () => {
    const r = await judgePhoto(await busyPicture(), async () => ({ tokens: 22, confidence: 32 }));
    expect(r.ok).toBe(true);
  });
  it("accepts a busy picture with only a few real words (a printed T-shirt)", async () => {
    const r = await judgePhoto(await busyPicture(), async () => ({ tokens: 3, confidence: 85 }));
    expect(r.ok).toBe(true);
  });
  it("accepts a busy picture when no word reader is given", async () => {
    expect((await judgePhoto(await busyPicture())).ok).toBe(true);
  });
});
