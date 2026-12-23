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

// Share link with no fixed recipient: WhatsApp lets the person pick the contact.
export function shareLink(lines: string[], url: string): string {
  return `https://wa.me/?text=${encodeURIComponent([...lines, url].join("\n"))}`;
}

// Lines for sharing one product: name and price, then the page link is added by shareLink.
export function productShareLines(p: { title: string; price: string }): string[] {
  return [p.title, `السعر: ${p.price}`];
}

export const PICKS_SHARE_LINES = ["اختيارنا من gatehub: منتجات مختارة من مصر توصل إلى اليمن خلال أسبوع"];
