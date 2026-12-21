// All money is handled in whole US cents to avoid floating-point drift.

export type PricingRules = {
  singleMargin: number; // 1.5 = +50%
  multiMargin: number; // 1.2 = +20%
  multiThreshold: number; // total quantity that triggers the multi margin
  logisticsCents: number; // charged once per order
};

export const defaultRules: PricingRules = {
  singleMargin: 1.5,
  multiMargin: 1.2,
  multiThreshold: 2,
  logisticsCents: 1000,
};

export type CartLine = { priceEgp: number; quantity: number };

export type PricedLine = { unitCents: number; quantity: number; lineCents: number };
export type PricedCart = {
  lines: PricedLine[];
  itemsCents: number;
  logisticsCents: number;
  totalCents: number;
  multiDiscountApplied: boolean;
};

function valid(n: number) {
  return Number.isFinite(n) && n > 0;
}

// Price of one item in cents, or null when it cannot be priced (item gets hidden).
export function unitPriceCents(priceEgp: number, egpPerUsd: number, margin: number): number | null {
  if (!valid(priceEgp) || !valid(egpPerUsd) || !valid(margin)) return null;
  // a multiple of 4 cents converts to riyals exactly, so line totals always add up on screen
  return Math.round(((priceEgp / egpPerUsd) * margin * 100) / 4) * 4;
}

// With 2+ pieces in the cart, the single most expensive piece keeps the single price and every
// other piece (other items, or extra quantity) gets the lower multi price. So adding something to
// a cart can never make the order cheaper. `unitCents` is the multi price; `lineCents` is exact.
export function priceCart(
  lines: CartLine[],
  egpPerUsd: number,
  rules: PricingRules = defaultRules,
): PricedCart | null {
  if (lines.length === 0) return null;
  const quantity = lines.reduce((n, l) => n + l.quantity, 0);
  const multi = quantity >= rules.multiThreshold;
  const singles: number[] = [];
  const multis: number[] = [];
  for (const l of lines) {
    if (!Number.isInteger(l.quantity) || l.quantity < 1) return null;
    const single = unitPriceCents(l.priceEgp, egpPerUsd, rules.singleMargin);
    const lower = unitPriceCents(l.priceEgp, egpPerUsd, rules.multiMargin);
    if (single === null || lower === null) return null;
    singles.push(single);
    multis.push(lower);
  }
  const top = multi ? singles.indexOf(Math.max(...singles)) : -1;
  const priced: PricedLine[] = lines.map((l, i) => {
    if (!multi) return { unitCents: singles[i], quantity: l.quantity, lineCents: singles[i] * l.quantity };
    const extra = i === top ? singles[i] - multis[i] : 0;
    return { unitCents: multis[i], quantity: l.quantity, lineCents: multis[i] * l.quantity + extra };
  });
  const itemsCents = priced.reduce((n, l) => n + l.lineCents, 0);
  return {
    lines: priced,
    itemsCents,
    logisticsCents: rules.logisticsCents,
    totalCents: itemsCents + rules.logisticsCents,
    multiDiscountApplied: multi,
  };
}
