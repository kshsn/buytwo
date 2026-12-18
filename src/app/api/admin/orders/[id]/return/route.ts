import { getAdminId } from "@/server/admin-session";
import { recordReturn } from "@/server/admin-orders";
import { getDb } from "@/server/db";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const r = await recordReturn(getDb(), await getAdminId(), id);
    if (r.ok) return Response.json(r);
    const status = r.error === "unauthorized" ? 401 : r.error === "not_found" ? 404 : 400;
    return Response.json({ error: r.error }, { status });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
