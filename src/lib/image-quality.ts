import sharp from "sharp";

// Reads the words in a picture. tokens = readable words of 3+ letters, confidence = 0-100.
export type Ocr = (png: Buffer) => Promise<{ tokens: number; confidence: number }>;

export type PhotoStats = { busy: number; range: number; tokens: number; confidence: number };
export type PhotoVerdict = { ok: boolean; reason: "blank" | "text" | null; stats: PhotoStats };

const SIDE = 240; // detail is measured on a 240 px copy
const BUSY_BLOCK_EDGES = 14; // strong edges inside a 12x12 block that make it "busy"
const OCR_FROM = 0.18; // only pictures with this much fine detail are read for words
const TEXT_TOKENS = 14; // this many readable words ...
const TEXT_CONFIDENCE = 50; // ... at this confidence = a size chart / infographic, not a photo
const BLANK_RANGE = 45; // darkest-to-lightest spread below this = an empty picture

// Is this a clean photo of the product? Size charts, infographics, text banners and blank
// pictures are not. The cheap measure runs on everything; words are read only where it is busy.
export async function judgePhoto(input: Buffer | string, ocr?: Ocr): Promise<PhotoVerdict> {
  const { data, info } = await sharp(input)
    .resize(SIDE, SIDE, { fit: "inside" })
    .flatten({ background: "#fff" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  let min = 255, max = 0;
  for (let i = 0; i < w * h; i++) {
    if (data[i] < min) min = data[i];
    if (data[i] > max) max = data[i];
  }
  let blocks = 0, busy = 0;
  for (let by = 0; by + 12 <= h; by += 12) {
    for (let bx = 0; bx + 12 <= w; bx += 12) {
      let edges = 0;
      for (let y = by; y < by + 12; y++) {
        for (let x = bx; x < bx + 11; x++) if (Math.abs(data[y * w + x] - data[y * w + x + 1]) > 60) edges++;
      }
      blocks++;
      if (edges >= BUSY_BLOCK_EDGES) busy++;
    }
  }
  const stats: PhotoStats = { busy: blocks ? busy / blocks : 0, range: max - min, tokens: 0, confidence: 0 };
  if (stats.range < BLANK_RANGE) return { ok: false, reason: "blank", stats };
  if (ocr && stats.busy >= OCR_FROM) {
    const png = await sharp(input).resize({ width: 900, height: 900, fit: "inside" }).flatten({ background: "#fff" }).greyscale().png().toBuffer();
    const read = await ocr(png);
    stats.tokens = read.tokens;
    stats.confidence = read.confidence;
    if (read.tokens >= TEXT_TOKENS && read.confidence >= TEXT_CONFIDENCE) return { ok: false, reason: "text", stats };
  }
  return { ok: true, reason: null, stats };
}
