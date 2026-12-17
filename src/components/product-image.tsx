"use client";

import { useState } from "react";

// Shows the product photo; when it is missing or fails to load, a plain
// placeholder keeps the layout and the page usable.
export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-brand-tint text-sm text-muted ${className}`} role="img" aria-label={alt}>
        لا توجد صورة
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />
  );
}
