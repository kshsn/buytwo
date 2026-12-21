// Click-to-chat link. wa.me falls back to WhatsApp Web when the app is missing.
export function whatsappLink(number: string | undefined, text: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const GREETING = "مرحبًا gatehub، أريد المساعدة في طلب.";

// Message for asking about one product from its page: item, code and price.
export function productInquiryMessage(p: { title: string; code: string; price: string }): string {
  return [`مرحبًا gatehub، أريد هذا المنتج:`, p.title, `الرمز: ${p.code}`, `السعر: ${p.price}`].join("\n");
}
