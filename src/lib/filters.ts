export type Candidate = {
  title: string;
  priceEgp: number | null | undefined;
  images: string[];
};

export type Verdict = { publish: true } | { publish: false; reason: string };

const ARABIC = /[؀-ۿ]/;

export function parseKeywords(csv: string): string[] {
  return csv.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
}

// Decides whether an imported item may go live. Titles are never rewritten:
// they come from the shop's Arabic page; an item without one stays hidden.
export function evaluate(item: Candidate, blocked: string[]): Verdict {
  const title = item.title?.trim() ?? "";
  if (!title) return { publish: false, reason: "empty title" };
  if (!item.priceEgp || !(item.priceEgp > 0)) return { publish: false, reason: "no price" };
  if (!item.images.some(Boolean)) return { publish: false, reason: "no image" };
  const lower = title.toLowerCase();
  const hit = blocked.find((k) => lower.includes(k));
  if (hit) return { publish: false, reason: `blocked keyword: ${hit}` };
  if (!ARABIC.test(title)) return { publish: false, reason: "no Arabic title" };
  return { publish: true };
}
