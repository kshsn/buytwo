// Turns what a customer typed into the digits WhatsApp's API needs (no plus sign).
// Yemen is the default country: 7xxxxxxxx or 07xxxxxxxx becomes 9677xxxxxxxx.
export function toWhatsAppId(raw: string, defaultCountry = "967"): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  const hadPlus = d.startsWith("+");
  d = d.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (!hadPlus && d.startsWith("0")) d = defaultCountry + d.slice(1);
  else if (!hadPlus && d.length === 9) d = defaultCountry + d;
  return d.length >= 10 && d.length <= 15 ? d : null;
}
