import { createWorker, type Worker } from "tesseract.js";
import type { Ocr } from "@/lib/image-quality";

// Word reader (Arabic + English) for the photo check. Used by scripts run on the owner's PC only.
// Language data is downloaded once into `cacheDir`. Call close() when finished.
export async function createOcr(cacheDir: string): Promise<{ ocr: Ocr; close: () => Promise<void> }> {
  const worker: Worker = await createWorker(["eng", "ara"], 1, { cachePath: cacheDir });
  const ocr: Ocr = async (png) => {
    const { data } = await worker.recognize(png);
    const tokens = (data.text ?? "")
      .split(/\s+/)
      .map((t) => t.replace(/[^\p{L}\p{N}]/gu, ""))
      .filter((t) => t.length >= 3).length;
    return { tokens, confidence: data.confidence ?? 0 };
  };
  return { ocr, close: async () => void (await worker.terminate()) };
}
