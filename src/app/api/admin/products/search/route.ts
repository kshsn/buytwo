import { searchProductsForAdmin } from "@/server/admin-create-order";
import { getAdminId } from "@/server/admin-session";
import { getDb } from "@/server/db";

// Admin only: product picker for the create-order form.
export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams.get("q") ?? "";
    const hits = await searchProductsForAdmin(getDb(), await getAdminId(), q);
    if (!hits) return Response.json({ error: "unauthorized" }, { status: 401 });
    return Response.json({ products: hits });
  } catch {
    return Response.json({ error: "server" }, { status: 500 });
  }
}
