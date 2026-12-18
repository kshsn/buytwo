"use client";

import { useSyncExternalStore } from "react";

export const CITIES = ["صنعاء", "عدن", "تعز", "إب", "الحديدة", "المكلا", "أخرى"] as const;
const KEY = "buytwo_city";

// The chosen city lives in localStorage; when storage is blocked it is kept in
// memory so the picker still works for the visit.
let memory = "";
const listeners = new Set<() => void>();

function read(): string {
  let value = memory;
  try {
    value = localStorage.getItem(KEY) ?? memory;
  } catch {
    /* storage blocked */
  }
  return (CITIES as readonly string[]).includes(value) ? value : "";
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function save(value: string) {
  memory = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}

export function CityPicker() {
  const city = useSyncExternalStore(subscribe, read, () => "");
  return (
    <label className="flex items-center gap-2 text-sm">
      <span>التوصيل إلى:</span>
      <select
        value={city}
        onChange={(e) => e.target.value !== city && save(e.target.value)}
        className="rounded border border-line bg-white px-2 text-ink"
        aria-label="اختر مدينتك"
      >
        <option value="">اختر مدينتك</option>
        {CITIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}
