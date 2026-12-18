import { z } from "zod";
import { getAdminId } from "@/server/admin-session";
import { bulkVisibility } from "@/server/admin-orders";
import { getDb } from "@/server/db";

const body = z.object({ ids: z.array(z.string().min(1).max(40)).min(1).max(500), visible: z.boolean() });

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  try {
    const r = await bulkVisibility(getDb(), await getAdminId(), parsed.data.ids, parsed.data.visible);
    if (r.ok) return Response.json(r);
    return Response.json({ error: r.error }, { status: r.error === "unauthorized" ? 401 : 400 });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
