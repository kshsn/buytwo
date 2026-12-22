import { orderRef } from "./order-message";

// Status updates go out days after the customer's last message, outside WhatsApp's 24-hour
// window, so they must be pre-approved templates. These are the exact texts to submit in Meta
// (language: Arabic, category: Utility). {{1}} is the order number, {{2}} the city.
export type TemplateDef = { name: string; body: string; params: (o: { number: number; city: string }) => string[] };

export const STATUS_TEMPLATES: Record<string, TemplateDef> = {
  verified: {
    name: "gatehub_payment_confirmed",
    body: "وصلنا التحويل وتم تأكيد الدفع ✅ سنشتري طلبك {{1}} من مصر الآن، ويصلك خلال أسبوع من تأكيد الدفع.",
    params: (o) => [orderRef(o.number)],
  },
  bought: {
    name: "gatehub_order_bought",
    body: "تم شراء طلبك {{1}} من مصر وهو الآن في طريقه إلينا. سنخبرك عند الشحن.",
    params: (o) => [orderRef(o.number)],
  },
  shipped: {
    name: "gatehub_order_shipped",
    body: "تم شحن طلبك {{1}} إلى {{2}}. سنتواصل معك عند وصوله. الإرجاع خلال ١٠ أيام من الاستلام.",
    params: (o) => [orderRef(o.number), o.city],
  },
};
