import { readAttribution } from "@/lib/attribution";
import { getDb } from "@/server/db";
import { recordEvent } from "@/server/track";

const BOT = /bot|crawl|spider|facebookexternalhit|meta-external|headless|monitor|uptime/i;

// Simple per-IP limit (one server process): 200 steps per minute.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 200;
}

// Collects one visitor step. Always answers quickly with no body; tracking must never slow or break the shop.
export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (limited(ip)) return new Response(null, { status: 429 });
  if (Number(req.headers.get("content-length") ?? 0) > 1_000) return new Response(null, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body) return new Response(null, { status: 400 });
  try {
    const r = await recordEvent(getDb(), body, readAttribution(req.headers.get("cookie")));
    return new Response(null, { status: r.ok ? 204 : 400 });
  } catch {
    return new Response(null, { status: 500 });
  }
}
