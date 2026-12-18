// All money is handled in whole US cents to avoid floating-point drift.

export type PricingRules = {
  singleMargin: number; // 1.8 = +80%
  multiMargin: number; // 1.2 = +20%
  multiThreshold: number; // total quantity that triggers the multi margin
  logisticsCents: number; // charged once per order
};

export const defaultRules: PricingRules = {
  singleMargin: 1.8,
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
  return Math.round((priceEgp / egpPerUsd) * margin * 100);
}

export function priceCart(
  lines: CartLine[],
  egpPerUsd: number,
  rules: PricingRules = defaultRules,
): PricedCart | null {
  if (lines.length === 0) return null;
  const quantity = lines.reduce((n, l) => n + l.quantity, 0);
  const multi = quantity >= rules.multiThreshold;
  const margin = multi ? rules.multiMargin : rules.singleMargin;
  const priced: PricedLine[] = [];
  for (const l of lines) {
    if (!Number.isInteger(l.quantity) || l.quantity < 1) return null;
    const unit = unitPriceCents(l.priceEgp, egpPerUsd, margin);
    if (unit === null) return null;
    priced.push({ unitCents: unit, quantity: l.quantity, lineCents: unit * l.quantity });
  }
  const itemsCents = priced.reduce((n, l) => n + l.lineCents, 0);
  return {
    lines: priced,
    itemsCents,
    logisticsCents: rules.logisticsCents,
    totalCents: itemsCents + rules.logisticsCents,
    multiDiscountApplied: multi,
  };
}
