import { AGE_RANGES } from "@/lib/age-ranges";
import { getCategory } from "@/lib/categories";

const SHOES = ["36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];
const CLOTHES = ["S", "M", "L", "XL", "XXL"];

// Sizes offered when the shop's page gave none: the customer must always be able to say
// which size they want for clothes and shoes. Things without sizes (bags, home...) get none.
export function defaultSizes(category: string): string[] {
  if (category === "shoes") return SHOES;
  const guide = getCategory(category)?.guide ?? null;
  if (guide === "kids") return AGE_RANGES.map((a) => a.label);
  return guide ? CLOTHES : [];
}
