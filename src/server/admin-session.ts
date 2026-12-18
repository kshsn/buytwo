import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { loadConfig } from "@/lib/config";

export type AdminSession = { adminId?: string };

// Returns the logged-in admin id, or null. Login itself is built in epic 005.
async function open() {
  return getIronSession<AdminSession>(await cookies(), {
    password: loadConfig().SESSION_SECRET,
    cookieName: "buytwo_admin",
    ttl: 60 * 60 * 12,
    cookieOptions: { sameSite: "strict", secure: process.env.NODE_ENV === "production", httpOnly: true },
  });
}

export async function getAdminId(): Promise<string | null> {
  const id = (await open()).adminId;
  if (!id) return null;
  // a deleted admin loses access at once, even with a valid cookie
  const { getDb } = await import("./db");
  return (await getDb().admin.findUnique({ where: { id }, select: { id: true } })) ? id : null;
}

export async function startAdminSession(adminId: string): Promise<void> {
  const s = await open();
  s.adminId = adminId;
  await s.save();
}

export async function endAdminSession(): Promise<void> {
  (await open()).destroy();
}
