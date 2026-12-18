import { z } from "zod";
import { startAdminSession } from "@/server/admin-session";
import { login } from "@/server/admin";
import { getDb } from "@/server/db";

const body = z.object({ username: z.string().min(1).max(60), password: z.string().min(1).max(200) });

// Per-IP limit (one server process): 30 attempts per 10 minutes, on top of the per-user lockout.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 30;
}

export async function POST(req: Request) {
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown")) return Response.json({ error: "blocked" }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  try {
    const r = await login(getDb(), parsed.data.username, parsed.data.password);
    if (!r.ok) return Response.json({ error: r.error }, { status: r.error === "blocked" ? 429 : 401 });
    await startAdminSession(r.adminId);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
