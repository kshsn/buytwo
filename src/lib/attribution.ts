import { z } from "zod";

// Meta puts these in every ad link: utm_source=fb, utm_id/utm_campaign = campaign id,
// utm_term = ad set id, utm_content = ad id. We keep them in a cookie so an order placed
// later (even days after the click) can be tied back to the ad.
export const ATTRIBUTION_COOKIE = "gh_attr";
export const ATTRIBUTION_DAYS = 30;

const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);

export const attributionSchema = z.object({
  s: id, // source, e.g. "fb"
  c: id.optional(), // campaign id
  a: id.optional(), // ad set id
  d: id.optional(), // ad id
});
export type Attribution = z.infer<typeof attributionSchema>;

// Reads the ad tags from a page address. Returns null when the visit was not from a tagged link.
export function parseAttribution(search: string): Attribution | null {
  const q = new URLSearchParams(search);
  // Google auto-tags ad clicks with gclid even when no utm tags are set
  const source = q.get("utm_source") ?? (q.get("gclid") || q.get("gbraid") || q.get("wbraid") ? "google" : null);
  if (!source) return null;
  const parsed = attributionSchema.safeParse({
    s: source.toLowerCase(),
    c: q.get("utm_id") ?? q.get("utm_campaign") ?? undefined,
    a: q.get("utm_term") ?? undefined,
    d: q.get("utm_content") ?? undefined,
  });
  // an invalid optional id is dropped instead of losing the whole visit
  if (parsed.success) return parsed.data;
  const s = id.safeParse(source.toLowerCase());
  return s.success ? { s: s.data } : null;
}

export function serializeAttribution(a: Attribution): string {
  return encodeURIComponent(JSON.stringify(a));
}

// Reads the cookie from a Cookie request header. Anything malformed counts as "no ad".
export function readAttribution(cookieHeader: string | null): Attribution | null {
  if (!cookieHeader) return null;
  const hit = cookieHeader.split(";").map((p) => p.trim()).find((p) => p.startsWith(`${ATTRIBUTION_COOKIE}=`));
  if (!hit) return null;
  try {
    const parsed = attributionSchema.safeParse(JSON.parse(decodeURIComponent(hit.slice(ATTRIBUTION_COOKIE.length + 1))));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// Names for the ids we know, so the admin shows words instead of numbers.
const NAMES: Record<string, string> = {
  "120249418243630489": "حملة: gatehub - Yemen traffic test",
  "120249423150750489": "أطفال (عدن، تعز، صنعاء، إب)",
  "120249418243640489": "نساء (كل اليمن)",
  "120249423150740489": "إعلان: Kids lion set",
  "120249418243650489": "إعلان: New Traffic Ad",
};

export function adLabel(a: { adSource: string | null; adCampaignId: string | null; adSetId: string | null; adId: string | null }): string | null {
  if (!a.adSource) return null;
  const parts = [a.adSetId, a.adId].filter((x): x is string => !!x).map((x) => NAMES[x] ?? x);
  const base = a.adSource === "fb" ? "Meta" : a.adSource === "google" ? "Google" : a.adSource;
  return parts.length ? `${base} — ${parts.join(" · ")}` : base;
}
