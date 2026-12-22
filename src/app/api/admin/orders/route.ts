import { loadConfig } from "@/lib/config";
import { createOrderForCustomer } from "@/server/admin-create-order";
import { getAdminId } from "@/server/admin-session";
import { getDb } from "@/server/db";
import { rulesFromEnv } from "@/server/storefront";

// Admin only: saves an order for a customer who asked the shop to place it.
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "invalid" }, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "invalid" }, { status: 400 });
  try {
    const r = await createOrderForCustomer(getDb(), await getAdminId(), body, rulesFromEnv(), loadConfig().RETURN_DAYS);
    if (r.ok) return Response.json(r);
    const status = r.error === "unauthorized" ? 401 : r.error === "invalid" ? 400 : r.error === "unavailable" ? 409 : 503;
    return Response.json({ error: r.error, removed: r.removed }, { status });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
