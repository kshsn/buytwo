// Many phones in Yemen type Arabic-Indic digits (٧٧٧…) or Persian ones (۷۷۷…).
// Orders need ordinary digits, so both are turned into 0-9 before the phone is checked.
export function normalizeDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}
