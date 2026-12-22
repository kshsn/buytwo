import { z } from "zod";

// The only steps we record. Nothing a visitor types is ever sent: only that a step happened.
export const TRACK_EVENTS = [
  "page_view",
  "scroll_50",
  "scroll_90",
  "add_to_cart",
  "form_start", // first touch of the order form
  "field_name", // a field was filled in (left with some text in it)
  "field_phone",
  "field_city",
  "submit_ok", // pressed send and the form was valid
  "submit_blocked", // pressed send but a field was missing/invalid; detail = which field
  "submit_error", // the server refused or failed; detail = which kind
  "order_placed",
] as const;
export type TrackEventName = (typeof TRACK_EVENTS)[number];

export const VISITOR_COOKIE = "gh_vid";

export const trackSchema = z.object({
  v: z.string().regex(/^[A-Za-z0-9-]{8,40}$/), // visitor id
  e: z.enum(TRACK_EVENTS),
  p: z.string().max(120).optional(), // page path without the query string
  d: z.string().regex(/^[a-z_]{1,20}$/).optional(), // short detail such as "phone"
});
export type TrackBody = z.infer<typeof trackSchema>;
