import { getDb } from "@/server/db";
import { validSharedSecret, validSignature } from "@/server/whatsapp-cloud";
import { handleInbound, newInboundState, parseInbound, type Inbound } from "@/server/whatsapp-inbound";
import { whatsappFromEnv, type WhatsAppEnv } from "@/server/whatsapp-runtime";
import { parseTwilioInbound, validTwilioSignature } from "@/server/whatsapp-twilio";

const state = newInboundState();

// Meta checks the address once when the webhook is set up.
export async function GET(req: Request) {
  const wa = whatsappFromEnv();
  const q = new URL(req.url).searchParams;
  if (wa && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === wa.verifyToken) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  }
  return Response.json({ error: "forbidden" }, { status: 403 });
}

// Checks the sender is who they say and pulls the customer messages out, whichever provider delivered them.
// Returns null when the call is not trusted, "invalid" when it is trusted but unreadable.
function readWebhook(wa: WhatsAppEnv, req: Request, raw: string): Inbound[] | "invalid" | null {
  if (wa.provider === "twilio") {
    const params = new URLSearchParams(raw);
    if (!validTwilioSignature(wa.webhookUrl, params, req.headers.get("x-twilio-signature"), wa.appSecret)) return null;
    return parseTwilioInbound(params) ?? "invalid";
  }
  const trusted = wa.provider === "360dialog"
    ? validSharedSecret(req.headers.get("x-webhook-secret"), wa.appSecret)
    : validSignature(raw, req.headers.get("x-hub-signature-256"), wa.appSecret);
  if (!trusted) return null;
  try {
    return parseInbound(JSON.parse(raw)) ?? "invalid";
  } catch {
    return "invalid";
  }
}

export async function POST(req: Request) {
  const wa = whatsappFromEnv();
  if (!wa) return Response.json({ error: "disabled" }, { status: 404 });
  const messages = readWebhook(wa, req, await req.text());
  if (messages === null) return Response.json({ error: "bad_signature" }, { status: 401 });
  if (messages === "invalid") return Response.json({ error: "invalid_body" }, { status: 400 });
  try {
    await handleInbound(messages, {
      sender: wa.sender,
      walletNumber: wa.walletNumber,
      state,
      lookupOrder: (number) => getDb().order.findUnique({ where: { number }, select: { totalCents: true } }),
    });
  } catch (e) {
    console.error("whatsapp webhook failed", e);
  }
  // always 200 once the call is trusted, so the provider does not keep retrying
  return Response.json({ ok: true });
}
