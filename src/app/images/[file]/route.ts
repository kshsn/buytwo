import { loadConfig } from "@/lib/config";
import { readStoredImage } from "@/server/image-file";

// Serves imported product images from IMAGE_DIR. (nginx can serve /images directly later.)
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const data = await readStoredImage(loadConfig().IMAGE_DIR, file);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
}
