import { getDb } from "@/server/db";
import { validSharedSecret, validSignature } from "@/server/whatsapp-cloud";
import { handleInbound, newInboundState, parseInbound } from "@/server/whatsapp-inbound";
import { whatsappFromEnv } from "@/server/whatsapp-runtime";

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

export async function POST(req: Request) {
  const wa = whatsappFromEnv();
  if (!wa) return Response.json({ error: "disabled" }, { status: 404 });
  const raw = await req.text();
  const trusted = wa.provider === "360dialog"
    ? validSharedSecret(req.headers.get("x-webhook-secret"), wa.appSecret)
    : validSignature(raw, req.headers.get("x-hub-signature-256"), wa.appSecret);
  if (!trusted) {
    return Response.json({ error: "bad_signature" }, { status: 401 });
  }
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return Response.json({ error: "invalid_body" }, { status: 400 }); }
  const messages = parseInbound(body);
  if (!messages) return Response.json({ error: "invalid_body" }, { status: 400 });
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
  // always 200 once the signature is valid, so Meta does not keep retrying
  return Response.json({ ok: true });
}
