import { readAttribution } from "@/lib/attribution";
import { loadConfig } from "@/lib/config";
import { buildOrderMessage, orderRef } from "@/lib/order-message";
import { whatsappLink } from "@/lib/whatsapp";
import { getDb } from "@/server/db";
import { createOrder } from "@/server/orders";
import { rulesFromEnv } from "@/server/storefront";

// Simple per-IP limit (one server process): 10 orders per 10 minutes.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

// Saves the order (prices locked server-side) and returns the WhatsApp link.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (limited(ip)) return Response.json({ error: "rate_limited" }, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "invalid" }, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "invalid" }, { status: 400 });
  try {
    const r = await createOrder(getDb(), body, rulesFromEnv(), readAttribution(req.headers.get("cookie")));
    if (!r.ok) {
      const status = r.error === "invalid" ? 400 : r.error === "unavailable" ? 409 : 503;
      return Response.json({ error: r.error, removed: r.removed }, { status });
    }
    const cfg = loadConfig();
    const text = buildOrderMessage(r.order, cfg.RETURN_DAYS, cfg.SITE_URL);
    return Response.json({
      number: r.order.number,
      ref: orderRef(r.order.number),
      wallet: (process.env.WALLET_NUMBER ?? "").trim() || null, // already shown on the public /payment page
      totalCents: r.order.totalCents,
      whatsapp: whatsappLink(cfg.WHATSAPP_NUMBER, text),
      message: text,
    });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
