import { TRACK_EVENTS, VISITOR_COOKIE, type TrackEventName } from "./tracking";

const MAX_AGE = 60 * 60 * 24 * 30;

// A random id kept in a cookie so steps from one phone can be counted as one visitor.
function visitorId(): string {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${VISITOR_COOKIE}=`));
  if (hit) return hit.slice(VISITOR_COOKIE.length + 1);
  const id = crypto.randomUUID();
  document.cookie = `${VISITOR_COOKIE}=${id}; max-age=${MAX_AGE}; path=/; SameSite=Lax`;
  return id;
}

// Sends one step to the server. Never throws and never waits: tracking must not get in the way.
export function track(event: TrackEventName, path?: string, detail?: string): void {
  if (typeof window === "undefined" || !TRACK_EVENTS.includes(event)) return;
  try {
    const body = JSON.stringify({ v: visitorId(), e: event, p: path?.slice(0, 120), d: detail });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {
    /* tracking is best effort */
  }
}
