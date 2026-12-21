// Prices are calculated and stored in whole US cents, and shown in Saudi riyals.
export const SAR_PER_USD = 3.75; // the riyal is pegged to the dollar

export function formatPrice(cents: number): string {
  return `${((cents * SAR_PER_USD) / 100).toFixed(2)} ر.س`;
}
