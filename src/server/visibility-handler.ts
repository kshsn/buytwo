import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { setVisibility } from "./catalog";

const body = z.object({ visible: z.boolean() });

export async function handleVisibility(
  db: PrismaClient,
  adminId: string | null,
  id: string,
  rawBody: unknown,
): Promise<{ status: number; body: Record<string, unknown> }> {
  if (!adminId) return { status: 401, body: { error: "unauthorized" } };
  const parsed = body.safeParse(rawBody);
  if (!parsed.success) return { status: 400, body: { error: "invalid body" } };
  try {
    await setVisibility(db, id, parsed.data.visible);
    return { status: 200, body: { id, visible: parsed.data.visible } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "Product not found") return { status: 404, body: { error: msg } };
    if (msg === "Product id is required") return { status: 400, body: { error: msg } };
    console.error("visibility update failed", e);
    return { status: 500, body: { error: "server error" } };
  }
}
