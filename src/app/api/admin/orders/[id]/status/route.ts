import { z } from "zod";
import { getAdminId } from "@/server/admin-session";
import { setOrderStatus } from "@/server/admin-orders";
import { getDb } from "@/server/db";

const body = z.object({ status: z.string().min(1).max(30) });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid_status" }, { status: 400 });
  const { id } = await ctx.params;
  try {
    const r = await setOrderStatus(getDb(), await getAdminId(), id, parsed.data.status);
    if (r.ok) return Response.json(r);
    const status = r.error === "unauthorized" ? 401 : r.error === "not_found" ? 404 : 400;
    return Response.json({ error: r.error }, { status });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
