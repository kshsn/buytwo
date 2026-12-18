export const CITIES = ["صنعاء", "عدن", "تعز", "إب", "الحديدة", "المكلا", "أخرى"] as const;

export function isCity(value: string): boolean {
  return (CITIES as readonly string[]).includes(value);
}
