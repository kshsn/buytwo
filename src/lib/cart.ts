// Cart logic (pure). Prices here are for display only: the server prices
// every order again from the database when the order is sent.

export type CartLine = {
  productId: string;
  title: string;
  image: string | null;
  code: string;
  size: string; // "" when the product has no sizes
  quantity: number;
  singleCents: number; // unit price when the cart has 1 item
  multiCents: number; // unit price when the cart has 2+ items
};

export const MAX_QTY = 10;

const same = (a: CartLine, productId: string, size: string) => a.productId === productId && a.size === size;

export function addLine(cart: CartLine[], line: CartLine): CartLine[] {
  const hit = cart.find((l) => same(l, line.productId, line.size));
  if (!hit) return [...cart, { ...line, quantity: Math.min(MAX_QTY, Math.max(1, line.quantity)) }];
  return cart.map((l) => (l === hit ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + line.quantity) } : l));
}

export function setQuantity(cart: CartLine[], productId: string, size: string, quantity: number): CartLine[] {
  if (quantity < 1) return removeLine(cart, productId, size);
  return cart.map((l) => (same(l, productId, size) ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l));
}

export function removeLine(cart: CartLine[], productId: string, size: string): CartLine[] {
  return cart.filter((l) => !same(l, productId, size));
}

export type Totals = { itemsCents: number; logisticsCents: number; totalCents: number; multi: boolean; count: number };

// Any 2+ items in total (different items, or quantity 2) puts every line on the multi price.
export function cartTotals(cart: CartLine[], logisticsCents = 1000, threshold = 2): Totals {
  const count = cart.reduce((n, l) => n + l.quantity, 0);
  if (count === 0) return { itemsCents: 0, logisticsCents: 0, totalCents: 0, multi: false, count: 0 };
  const multi = count >= threshold;
  const itemsCents = cart.reduce((n, l) => n + (multi ? l.multiCents : l.singleCents) * l.quantity, 0);
  return { itemsCents, logisticsCents, totalCents: itemsCents + logisticsCents, multi, count };
}

export function isValidCart(value: unknown): value is CartLine[] {
  return (
    Array.isArray(value) &&
    value.every(
      (l) =>
        l && typeof l.productId === "string" && typeof l.title === "string" && typeof l.size === "string" &&
        Number.isInteger(l.quantity) && l.quantity >= 1 && l.quantity <= MAX_QTY &&
        Number.isInteger(l.singleCents) && Number.isInteger(l.multiCents),
    )
  );
}
