import { getDb } from "@/server/db";
import { getMenu } from "@/server/menu";

export async function GET() {
  try {
    const menu = await getMenu(getDb());
    return Response.json(menu, { headers: { "cache-control": "public, max-age=300" } });
  } catch {
    return Response.json({ error: "menu_unavailable" }, { status: 503 });
  }
}
