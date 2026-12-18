import type { PrismaClient } from "@/generated/prisma/client";
import { CATEGORIES } from "@/lib/categories";

export type MenuSub = { name: string; q: string; image: string | null };
export type MenuCategory = { slug: string; name: string; image: string | null; subs: MenuSub[] };

const TTL_MS = 30 * 60 * 1000;
let cache: { at: number; data: MenuCategory[] } | null = null;

export function resetMenuCache() {
  cache = null;
}

// Data for the mega menu: every category with its shortcuts, each shown with a photo of a real
// product that matches. Shortcuts with no matching product are left out. One query, kept 30 minutes.
export async function getMenu(db: PrismaClient, now = Date.now()): Promise<MenuCategory[]> {
  if (cache && now - cache.at < TTL_MS) return cache.data;
  const rows = await db.product.findMany({
    where: { visible: true },
    select: { category: true, title: true, images: true },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
  });
  const data: MenuCategory[] = [];
  for (const c of CATEGORIES) {
    const mine = rows.filter((r) => r.category === c.slug);
    if (mine.length === 0) continue;
    const subs: MenuSub[] = [];
    for (const s of c.subs) {
      const words = s.q.split("|");
      const hits = mine.filter((r) => words.some((w) => r.title.includes(w)));
      if (hits.length === 0) continue;
      subs.push({ name: s.name, q: s.q, image: hits.find((r) => r.images[0])?.images[0] ?? null });
    }
    data.push({ slug: c.slug, name: c.name, image: mine.find((r) => r.images[0])?.images[0] ?? null, subs });
  }
  cache = { at: now, data };
  return data;
}
