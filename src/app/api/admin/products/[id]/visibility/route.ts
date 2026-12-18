import { getAdminId } from "@/server/admin-session";
import { getDb } from "@/server/db";
import { handleVisibility } from "@/server/visibility-handler";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const json = await req.json().catch(() => null);
  const out = await handleVisibility(getDb(), await getAdminId(), id, json);
  return Response.json(out.body, { status: out.status });
}
