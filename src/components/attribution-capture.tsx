"use client";

import { useEffect } from "react";
import { ATTRIBUTION_COOKIE, ATTRIBUTION_DAYS, parseAttribution, serializeAttribution } from "@/lib/attribution";

// Remembers which paid ad brought the visitor (30 days) so an order placed later can be tied
// to it. Renders nothing. A newer tagged visit replaces the old one; untagged visits change nothing.
export function AttributionCapture() {
  useEffect(() => {
    const a = parseAttribution(window.location.search);
    if (!a) return;
    const maxAge = ATTRIBUTION_DAYS * 86_400;
    document.cookie = `${ATTRIBUTION_COOKIE}=${serializeAttribution(a)}; max-age=${maxAge}; path=/; SameSite=Lax`;
  }, []);
  return null;
}
