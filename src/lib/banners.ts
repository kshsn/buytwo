import { z } from "zod";

export const bannerSchema = z.object({
  text: z.string().min(1),
  start: z.string(), // YYYY-MM-DD
  end: z.string(), // YYYY-MM-DD
  image: z.string().optional(),
});
export type Banner = z.infer<typeof bannerSchema>;

export function parseBanners(json: string): Banner[] {
  try {
    const parsed = z.array(bannerSchema).safeParse(JSON.parse(json || "[]"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

// The banner shown today (inclusive dates); with overlaps the later start wins.
export function activeBanner(banners: Banner[], today: string): Banner | null {
  const live = banners.filter((b) => b.start <= today && today <= b.end);
  live.sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
  return live[0] ?? null;
}
