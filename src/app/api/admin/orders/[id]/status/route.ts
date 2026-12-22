import { z } from "zod";
import { getAdminId } from "@/server/admin-session";
import { setOrderStatus } from "@/server/admin-orders";
import { getDb } from "@/server/db";

import { makeNotifier } from "@/server/whatsapp-notify";
import { whatsappFromEnv } from "@/server/whatsapp-runtime";

const body = z.object({ status: z.string().min(1).max(30) });

// Best effort: a failed WhatsApp message never blocks the status change.
async function notifyCustomer(orderId: string, status: string) {
  try {
    const wa = whatsappFromEnv();
    if (!wa) return;
    const order = await getDb().order.findUnique({ where: { id: orderId }, select: { number: true, city: true, phone: true } });
    if (order) await makeNotifier(wa.sender)(order, status);
  } catch (e) {
    console.error("order notification failed", e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid_status" }, { status: 400 });
  const { id } = await ctx.params;
  try {
    const r = await setOrderStatus(getDb(), await getAdminId(), id, parsed.data.status);
    if (r.ok) {
      if (r.changed) await notifyCustomer(id, parsed.data.status);
      return Response.json(r);
    }
    const status = r.error === "unauthorized" ? 401 : r.error === "not_found" ? 404 : 400;
    return Response.json({ error: r.error }, { status });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
