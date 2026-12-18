import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";

const KEYLEN = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, KEYLEN, (e, k) => (e ? reject(e) : resolve(k))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await derive(password, Buffer.from(saltHex, "hex"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export type CreateAdminResult = { ok: true } | { ok: false; error: "weak_password" | "empty_username" | "exists" };

// Run from the server only (a script); no web page can call this.
export async function createAdmin(db: PrismaClient, username: string, password: string): Promise<CreateAdminResult> {
  const name = username.trim().toLowerCase();
  if (!name) return { ok: false, error: "empty_username" };
  if (password.length < 12) return { ok: false, error: "weak_password" };
  const hash = await hashPassword(password);
  try {
    await db.admin.create({ data: { username: name, passwordHash: hash } });
    return { ok: true };
  } catch {
    // unique username: also covers two creates at the same moment
    return { ok: false, error: "exists" };
  }
}

export const MAX_FAILS = 5;
export const WINDOW_MS = 10 * 60_000;
export const BLOCK_MS = 15 * 60_000;

export type LoginResult = { ok: true; adminId: string } | { ok: false; error: "invalid" | "blocked" };

export async function login(db: PrismaClient, username: string, password: string, now = new Date()): Promise<LoginResult> {
  const name = username.trim().toLowerCase();
  if (!name || !password) return { ok: false, error: "invalid" };

  const fails = await db.loginAttempt.findMany({
    where: { username: name, success: false, at: { gte: new Date(now.getTime() - WINDOW_MS - BLOCK_MS) } },
    orderBy: { at: "asc" },
  });
  // blocked for 15 minutes after the 5th failure inside a 10-minute window
  for (let i = MAX_FAILS - 1; i < fails.length; i++) {
    const span = fails[i].at.getTime() - fails[i - (MAX_FAILS - 1)].at.getTime();
    if (span <= WINDOW_MS && now.getTime() - fails[i].at.getTime() < BLOCK_MS) return { ok: false, error: "blocked" };
  }

  const admin = await db.admin.findUnique({ where: { username: name } });
  // verify against a dummy hash for unknown users so timing does not reveal them
  const good = admin ? await verifyPassword(password, admin.passwordHash) : (await verifyPassword(password, "00:00"), false);
  await db.loginAttempt.create({ data: { username: name, success: good, at: now } });
  return good && admin ? { ok: true, adminId: admin.id } : { ok: false, error: "invalid" };
}
