import type { PrismaClient } from "@/generated/prisma/client";
import { adLabel } from "@/lib/attribution";

export const STATUSES = ["new", "slip_received", "verified", "bought", "shipped"] as const;
export type Status = (typeof STATUSES)[number];

const DAY = 86_400_000;
export const OVERDUE_DAYS = 6;
export const RETURN_DAYS = 10;

export type SetStatusResult =
  | { ok: true; changed: boolean }
  | { ok: false; error: "unauthorized" | "invalid_status" | "not_found" | "bad_step" };

// Moves an order one step forward. Setting the current status again changes nothing.
export async function setOrderStatus(db: PrismaClient, adminId: string | null, orderId: string, status: string, now = new Date()): Promise<SetStatusResult> {
  if (!adminId) return { ok: false, error: "unauthorized" };
  if (!(STATUSES as readonly string[]).includes(status)) return { ok: false, error: "invalid_status" };
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "not_found" };
  if (order.status === status) return { ok: true, changed: false };
  if (STATUSES.indexOf(status as Status) !== STATUSES.indexOf(order.status as Status) + 1) return { ok: false, error: "bad_step" };

  try {
    await db.$transaction([
      db.order.update({ where: { id: orderId, status: order.status }, data: { status } }),
      db.orderEvent.create({ data: { orderId, status, adminId, at: now } }),
    ]);
  } catch {
    // a second identical request won the race: nothing changes
    return { ok: true, changed: false };
  }
  return { ok: true, changed: true };
}

export type OrderRow = {
  id: string; number: number; city: string; totalCents: number; status: string; lockedAt: Date; overdue: boolean; returnRequested: boolean;
  ad: string | null; // which paid campaign/ad it came from; null for direct visitors
};

export async function listOrders(
  db: PrismaClient,
  adminId: string | null,
  opts: { q?: string; overdueOnly?: boolean } = {},
  now = new Date(),
): Promise<{ ok: true; orders: OrderRow[] } | { ok: false; error: "unauthorized" }> {
  if (!adminId) return { ok: false, error: "unauthorized" };
  const q = (opts.q ?? "").trim().slice(0, 40);
  const num = /^\d+$/.test(q) && q.length < 9 ? Number(q) : null;
  const rows = await db.order.findMany({
    where: q ? { OR: [...(num !== null ? [{ number: num }] : []), { city: { contains: q, mode: "insensitive" as const } }] } : {},
    orderBy: { lockedAt: "desc" },
    take: 200,
    include: { events: { where: { status: "verified" } } },
  });
  const cutoff = now.getTime() - OVERDUE_DAYS * DAY;
  const out = rows.map((o) => ({
    id: o.id, number: o.number, city: o.city, totalCents: o.totalCents, status: o.status, lockedAt: o.lockedAt,
    overdue: ["verified", "bought"].includes(o.status) && o.events.some((e) => e.at.getTime() < cutoff),
    returnRequested: o.returnRequestedAt !== null,
    ad: adLabel(o),
  }));
  return { ok: true, orders: opts.overdueOnly ? out.filter((o) => o.overdue) : out };
}

export async function getOrderDetail(db: PrismaClient, adminId: string | null, orderId: string) {
  if (!adminId) return null;
  return db.order.findUnique({ where: { id: orderId }, include: { items: true, events: { orderBy: { at: "asc" } } } });
}

export type ReturnResult =
  | { ok: true; created: boolean; pastPolicy: boolean }
  | { ok: false; error: "unauthorized" | "not_found" | "not_shipped" };

// Only a shipped order can have a return; recording twice keeps the first entry.
export async function recordReturn(db: PrismaClient, adminId: string | null, orderId: string, now = new Date()): Promise<ReturnResult> {
  if (!adminId) return { ok: false, error: "unauthorized" };
  const order = await db.order.findUnique({ where: { id: orderId }, include: { events: { where: { status: "shipped" } } } });
  if (!order) return { ok: false, error: "not_found" };
  if (order.status !== "shipped") return { ok: false, error: "not_shipped" };
  const shippedAt = order.events[0]?.at ?? order.lockedAt;
  const pastPolicy = now.getTime() - shippedAt.getTime() > RETURN_DAYS * DAY;
  if (order.returnRequestedAt) return { ok: true, created: false, pastPolicy };
  const r = await db.order.updateMany({ where: { id: orderId, returnRequestedAt: null }, data: { returnRequestedAt: now } });
  return { ok: true, created: r.count === 1, pastPolicy };
}

// Hides or unhides many products in one statement: all or nothing.
export async function bulkVisibility(db: PrismaClient, adminId: string | null, ids: string[], visible: boolean) {
  if (!adminId) return { ok: false as const, error: "unauthorized" as const };
  if (ids.length === 0) return { ok: false as const, error: "empty" as const };
  const r = await db.product.updateMany({ where: { id: { in: ids.slice(0, 500) }, visible: !visible }, data: { visible } });
  return { ok: true as const, changed: r.count };
}
