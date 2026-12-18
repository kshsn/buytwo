import { endAdminSession } from "@/server/admin-session";

export async function POST() {
  await endAdminSession();
  return Response.json({ ok: true });
}
