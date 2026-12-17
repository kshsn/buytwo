// Kids age ranges. Importers must store a product's sizes using these ids
// (for example "2-4y") for the filter to match.
export const AGE_RANGES = [
  { id: "0-3m", label: "0–3 أشهر", height: "50–62 سم" },
  { id: "3-12m", label: "3–12 شهرًا", height: "62–80 سم" },
  { id: "2-4y", label: "2–4 سنوات", height: "86–104 سم" },
  { id: "5-8y", label: "5–8 سنوات", height: "110–128 سم" },
  { id: "9-14y", label: "9–14 سنة", height: "134–164 سم" },
] as const;

const IDS: string[] = AGE_RANGES.map((a) => a.id);

export function parseAges(csv: string | undefined): string[] {
  return [...new Set((csv ?? "").split(",").map((s) => s.trim()).filter((s) => IDS.includes(s)))];
}

export function toggleAge(current: string[], id: string): string[] {
  return current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
}
