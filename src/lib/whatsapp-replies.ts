import { RETURN_DAYS_DEFAULT } from "./whatsapp-constants";

export type Reply = { key: string; text: string };

// Normalizes Arabic text for matching: no diacritics, one alef, one ya, one space.
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .toLowerCase()
    .replace(/[؟?!.,،؛:;"'()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Rule = { key: string; words: string[]; text: string };

const RULES: Rule[] = [
  {
    key: "payment",
    words: ["دفع", "ادفع", "تحويل", "محفظه", "كيف ادفع"],
    text: "للدفع: حوّل إجمالي الطلب إلى المحفظة ثم أرسل لنا صورة سند التحويل. بعد التأكد من الدفع نشتري طلبك من مصر ونشحنه خلال أسبوع. سيرسل لك ممثل خدمة العملاء رقم المحفظة داخل المحادثة.",
  },
  {
    key: "delivery",
    words: ["توصيل", "شحن", "متى يوصل", "كم يوم", "مده"],
    text: "التوصيل إلى اليمن خلال أسبوع من تأكيد الدفع. الشحن ٣٧.٥٠ ر.س للطلب الواحد.",
  },
  {
    key: "return",
    words: ["ارجاع", "استرجاع", "استبدال", "ترجيع"],
    text: `الإرجاع خلال ${RETURN_DAYS_DEFAULT} أيام من الاستلام، وأجرة شحن الإرجاع على العميل.`,
  },
  {
    key: "price",
    words: ["سعر", "كم", "بكم", "اسعار", "تكلفه"],
    text: "الأسعار بالريال السعودي. عند طلب قطعتين أو أكثر يقلّ سعر القطع الإضافية تلقائيًا. اختر القطع من الموقع وأرسل الطلب لنا مباشرة.",
  },
];

export const WELCOME: Reply = {
  key: "welcome",
  text: "أهلًا بك في gatehub 🌟 اختر القطع من الموقع وأرسل الطلب لنا مباشرة، والتوصيل إلى اليمن خلال أسبوع من تأكيد الدفع. اكتب: دفع، توصيل، إرجاع أو سعر وسنجيبك فورًا، أو انتظر ممثل خدمة العملاء.",
};

export const SLIP_RECEIVED: Reply = {
  key: "slip",
  text: "وصلتنا صورة سند التحويل 🌟 سيتأكد ممثل خدمة العملاء من الدفع ويؤكد لك الطلب قريبًا.",
};

// The first rule whose word appears in the customer's text wins; nothing matches -> null,
// so a person answers. Words are matched as whole words, so "كم" does not match "كمبيوتر".
export function autoReply(text: string): Reply | null {
  const t = ` ${normalizeArabic(text)} `;
  for (const r of RULES) {
    if (r.words.some((w) => t.includes(` ${normalizeArabic(w)} `))) return { key: r.key, text: r.text };
  }
  return null;
}

// An order message sent from the site always starts with this; it gets the order reply.
export function isOrderMessage(text: string): boolean {
  return /^\s*طلب جديد GH-\d{5}/.test(text);
}
