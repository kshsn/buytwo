import { toWhatsAppId } from "@/lib/whatsapp-phone";
import { STATUS_TEMPLATES } from "@/lib/whatsapp-templates";
import type { CloudSender } from "./whatsapp-cloud";

export type Notifier = (order: { number: number; city: string; phone: string }, status: string) => Promise<boolean>;

// Sends the customer the approved template for a new order status. Statuses without a template
// (new, slip_received) send nothing. Never throws.
export function makeNotifier(sender: CloudSender): Notifier {
  return async (order, status) => {
    const t = STATUS_TEMPLATES[status];
    const to = toWhatsAppId(order.phone);
    if (!t || !to) return false;
    return sender.sendTemplate(to, t.name, t.params(order));
  };
}
