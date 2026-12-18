"use client";

import { useCallback, useSyncExternalStore } from "react";
import { addLine, isValidCart, removeLine, setQuantity, type CartLine } from "./cart";

const KEY = "buytwo_cart";
const EMPTY: CartLine[] = [];
let memory: CartLine[] = EMPTY;
let cache: { raw: string | null; value: CartLine[] } = { raw: null, value: EMPTY };
const listeners = new Set<() => void>();

// Cart holds only product ids, sizes and display prices: nothing sensitive.
function snapshot(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return memory;
  }
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (isValidCart(parsed)) value = parsed;
  } catch {
    value = EMPTY;
  }
  cache = { raw, value };
  return value;
}

function write(next: CartLine[]) {
  memory = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: cart lives in memory for this visit */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCart() {
  const cart = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const add = useCallback((l: CartLine) => write(addLine(snapshot(), l)), []);
  const setQty = useCallback((id: string, size: string, q: number) => write(setQuantity(snapshot(), id, size, q)), []);
  const remove = useCallback((id: string, size: string) => write(removeLine(snapshot(), id, size)), []);
  const clear = useCallback(() => write([]), []);
  return { cart, add, setQty, remove, clear };
}
