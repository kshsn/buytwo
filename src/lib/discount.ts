// Percentage off, from the source shop's old (list) price and current price in EGP.
// Whole percent; null when there is no real discount.
export function discountPercent(listPrice: number | null | undefined, price: number): number | null {
  if (!listPrice || !(listPrice > price) || !(price > 0)) return null;
  const pct = Math.round(((listPrice - price) / listPrice) * 100);
  return pct >= 1 && pct <= 90 ? pct : null; // above 90% is almost surely a wrong old price
}
