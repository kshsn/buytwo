import { z } from "zod";
import { formatPrice } from "@/lib/money";
import { orderRef } from "@/lib/order-message";
import { autoReply, isOrderMessage, SLIP_RECEIVED, WELCOME } from "@/lib/whatsapp-replies";
import type { CloudSender } from "./whatsapp-cloud";

const msg = z.object({
  id: z.string(),
  from: z.string(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
});
const payload = z.object({
  entry: z.array(z.object({ changes: z.array(z.object({ value: z.object({ messages: z.array(msg).optional() }) })) })),
});

export type Inbound = { id: string; from: string; type: string; text: string };

// Pulls the customer messages out of Meta's webhook body. Delivery receipts and other events are ignored.
export function parseInbound(body: unknown): Inbound[] | null {
  const p = payload.safeParse(body);
  if (!p.success) return null;
  return p.data.entry.flatMap((e) => e.changes).flatMap((c) => c.value.messages ?? []).map((m) => ({ id: m.id, from: m.from, type: m.type, text: m.text?.body ?? "" }));
}

export type InboundDeps = {
  sender: CloudSender;
  walletNumber?: string;
  lookupOrder: (number: number) => Promise<{ totalCents: number } | null>;
  state?: { seenIds: Set<string>; lastWelcome: Map<string, number> };
  now?: () => number;
};

export function newInboundState() {
  return { seenIds: new Set<string>(), lastWelcome: new Map<string, number>() };
}

const DAY = 86_400_000;

// Replies automatically where the answer is known; otherwise stays quiet so a person answers.
// Meta retries a webhook it thinks failed, so each message id is answered once.
export async function handleInbound(messages: Inbound[], deps: InboundDeps): Promise<number> {
  const state = (deps.state ??= newInboundState());
  const now = (deps.now ?? Date.now)();
  let sent = 0;
  for (const m of messages) {
    if (state.seenIds.has(m.id)) continue;
    state.seenIds.add(m.id);
    if (state.seenIds.size > 5000) state.seenIds.delete(state.seenIds.values().next().value as string);

    let text: string | null = null;
    if (m.type === "image" || m.type === "document") text = SLIP_RECEIVED.text;
    else if (m.type === "text") {
      if (isOrderMessage(m.text)) text = await orderReply(m.text, deps);
      else {
        text = autoReply(m.text)?.text ?? null;
        if (!text && now - (state.lastWelcome.get(m.from) ?? 0) > DAY) {
          state.lastWelcome.set(m.from, now);
          text = WELCOME.text;
        }
      }
    }
    if (text && (await deps.sender.sendText(m.from, text))) sent++;
  }
  return sent;
}

async function orderReply(text: string, deps: InboundDeps): Promise<string> {
  const n = /GH-(\d{5})/.exec(text);
  const order = n ? await deps.lookupOrder(Number(n[1])) : null;
  const ref = n ? orderRef(Number(n[1])) : "";
  const lines = [`أهلًا بك في gatehub 🌟 استلمنا طلبك ${ref}.`];
  if (order) lines.push(`الإجمالي: ${formatPrice(order.totalCents)}.`);
  lines.push(
    deps.walletNumber
      ? `للدفع حوّل المبلغ إلى المحفظة: ${deps.walletNumber} ثم أرسل لنا صورة سند التحويل هنا.`
      : "سيرسل لك ممثل خدمة العملاء بيانات الدفع الآن، ثم أرسل لنا صورة سند التحويل.",
  );
  lines.push("بعد التأكد من الدفع نشتري طلبك من مصر ونشحنه خلال أسبوع.");
  return lines.join("\n");
}
