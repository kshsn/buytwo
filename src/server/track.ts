import type { PrismaClient } from "@/generated/prisma/client";
import { adLabel, type Attribution } from "@/lib/attribution";
import { trackSchema } from "@/lib/tracking";

// Saves one visitor step. Bad input is refused, never stored.
export async function recordEvent(db: PrismaClient, raw: unknown, attribution: Attribution | null, at = new Date()): Promise<{ ok: boolean }> {
  const parsed = trackSchema.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const { v, e, p, d } = parsed.data;
  await db.trackEvent.create({
    data: {
      visitor: v, event: e, path: p ?? null, detail: d ?? null, at,
      adSource: attribution?.s ?? null, adCampaignId: attribution?.c ?? null, adSetId: attribution?.a ?? null, adId: attribution?.d ?? null,
    },
  });
  return { ok: true };
}

export type FunnelRow = {
  label: string; // the ad, or "زيارة مباشرة"
  visitors: number;
  scrolled: number;
  product: number; // opened a product page
  added: number; // added to cart
  cart: number; // opened the cart (which is also the order form)
  formStarted: number; // touched the form
  tried: number; // pressed send (valid or not)
  ordered: number;
};

export type FunnelReport =
  | {
      ok: true;
      days: number;
      rows: FunnelRow[];
      fields: { name: number; phone: number; city: number }; // visitors who filled each field
      blocked: Record<string, number>; // visitors whose send was blocked, by field
      errors: Record<string, number>; // visitors who got a server error, by kind
    }
  | { ok: false; error: "unauthorized" };

const DIRECT = "زيارة مباشرة";
const DAY = 86_400_000;

// Counts distinct visitors at each step, grouped by the ad they came from (the first tagged visit wins).
export async function funnelReport(db: PrismaClient, adminId: string | null, days = 7, now = new Date()): Promise<FunnelReport> {
  if (!adminId) return { ok: false, error: "unauthorized" };
  const since = new Date(now.getTime() - days * DAY);
  const events = await db.trackEvent.findMany({
    where: { at: { gte: since } },
    orderBy: { at: "asc" },
    take: 200_000,
    select: { visitor: true, event: true, path: true, detail: true, adSource: true, adCampaignId: true, adSetId: true, adId: true },
  });

  const visitors = new Map<string, { label: string | null; steps: Set<string> }>();
  for (const e of events) {
    const v = visitors.get(e.visitor) ?? { label: null, steps: new Set<string>() };
    visitors.set(e.visitor, v);
    if (!v.label && e.adSource) v.label = adLabel(e);
    const path = e.path ?? "";
    switch (e.event) {
      case "page_view":
        v.steps.add("visit");
        if (path.startsWith("/product/")) v.steps.add("product");
        if (path === "/cart" || path.startsWith("/cart/")) v.steps.add("cart");
        break;
      case "scroll_50":
      case "scroll_90":
        v.steps.add("scrolled");
        break;
      case "add_to_cart": v.steps.add("added"); break;
      case "form_start": v.steps.add("form"); break;
      case "submit_ok": v.steps.add("tried"); break;
      case "submit_blocked": v.steps.add("tried"); v.steps.add(`blocked:${e.detail ?? "?"}`); break;
      case "submit_error": v.steps.add(`error:${e.detail ?? "?"}`); break;
      case "order_placed": v.steps.add("ordered"); break;
      default:
        if (e.event.startsWith("field_")) v.steps.add(e.event);
    }
  }

  const groups = new Map<string, FunnelRow>();
  const fields = { name: 0, phone: 0, city: 0 };
  const blocked: Record<string, number> = {};
  const errors: Record<string, number> = {};
  for (const v of visitors.values()) {
    const label = v.label ?? DIRECT;
    const row = groups.get(label) ?? { label, visitors: 0, scrolled: 0, product: 0, added: 0, cart: 0, formStarted: 0, tried: 0, ordered: 0 };
    groups.set(label, row);
    row.visitors += 1;
    if (v.steps.has("scrolled")) row.scrolled += 1;
    if (v.steps.has("product")) row.product += 1;
    if (v.steps.has("added")) row.added += 1;
    if (v.steps.has("cart")) row.cart += 1;
    if (v.steps.has("form")) row.formStarted += 1;
    if (v.steps.has("tried")) row.tried += 1;
    if (v.steps.has("ordered")) row.ordered += 1;
    if (v.steps.has("field_name")) fields.name += 1;
    if (v.steps.has("field_phone")) fields.phone += 1;
    if (v.steps.has("field_city")) fields.city += 1;
    for (const s of v.steps) {
      if (s.startsWith("blocked:")) blocked[s.slice(8)] = (blocked[s.slice(8)] ?? 0) + 1;
      if (s.startsWith("error:")) errors[s.slice(6)] = (errors[s.slice(6)] ?? 0) + 1;
    }
  }
  return { ok: true, days, rows: [...groups.values()].sort((a, b) => b.visitors - a.visitors), fields, blocked, errors };
}
