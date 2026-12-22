"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/track";

// Records each page a visitor opens and how far they scroll (halfway, nearly the end). Admin pages are skipped.
export function PageTracker() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    track("page_view", path);
    let half = false;
    let end = false;
    function onScroll() {
      const seen = (window.scrollY + window.innerHeight) / Math.max(1, document.documentElement.scrollHeight);
      if (!half && seen >= 0.5) { half = true; track("scroll_50", path); }
      if (!end && seen >= 0.9) { end = true; track("scroll_90", path); }
      if (half && end) window.removeEventListener("scroll", onScroll);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);
  return null;
}
