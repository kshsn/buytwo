import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { loadConfig } from "@/lib/config";

export type AdminSession = { adminId?: string };

// Returns the logged-in admin id, or null. Login itself is built in epic 005.
export async function getAdminId(): Promise<string | null> {
  const session = await getIronSession<AdminSession>(await cookies(), {
    password: loadConfig().SESSION_SECRET,
    cookieName: "buytwo_admin",
    cookieOptions: { sameSite: "strict", secure: true, httpOnly: true },
  });
  return session.adminId ?? null;
}
