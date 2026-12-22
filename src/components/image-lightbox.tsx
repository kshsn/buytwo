"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ImageLightboxProps {
  images: string[];
  alt: string;
  start: number;
  onClose: () => void;
}

// Full-screen viewer: arrows or swipe buttons to change angle, click or tap the photo to zoom in
// (then drag or scroll to look around; pinch also works on phones), Esc to close.
export function ImageLightbox({ images, alt, start, onClose }: ImageLightboxProps) {
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const last = images.length - 1;

  const go = (to: number) => {
    setIndex(Math.min(last, Math.max(0, to)));
    setZoomed(false);
  };

  useEffect(() => {
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // the page is RTL: the left arrow goes forward
      if (e.key === "ArrowLeft") { setIndex((i) => Math.min(last, i + 1)); setZoomed(false); }
      if (e.key === "ArrowRight") { setIndex((i) => Math.max(0, i - 1)); setZoomed(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last, onClose]);

  useEffect(() => {
    const el = boxRef.current;
    if (zoomed && el) {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    }
  }, [zoomed, index]);

  // Rendered on <body>: the page wrapper keeps a transform from its fade-in animation, which would
  // otherwise make "fixed" mean "as tall as the page" and push the photo off a phone screen.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-50 flex flex-col bg-black/95">
      <div className="flex items-center justify-between p-3 text-white">
        <span className="text-sm">{index + 1} / {images.length}</span>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="إغلاق" className="min-h-11 min-w-11 rounded-full bg-white/15 text-2xl">×</button>
      </div>
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-auto">
        <button
          type="button"
          onClick={() => setZoomed((z) => !z)}
          aria-label={zoomed ? "تصغير الصورة" : "تكبير الصورة"}
          className={`mx-auto flex ${zoomed ? "w-[250%] max-w-none cursor-zoom-out" : "h-full w-full cursor-zoom-in items-center justify-center"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[index]} alt={alt} className={zoomed ? "h-auto w-full" : "max-h-full max-w-full object-contain"} />
        </button>
      </div>
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-3 p-3">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="الصورة السابقة" className="min-h-11 min-w-11 rounded-full bg-white/15 text-2xl text-white disabled:opacity-30">›</button>
          <ul className="flex gap-2 overflow-x-auto">
            {images.map((src, i) => (
              <li key={src} className="shrink-0">
                <button type="button" onClick={() => go(i)} aria-label={`الصورة ${i + 1}`} aria-current={i === index} className={`block h-14 w-11 overflow-hidden rounded border-2 ${i === index ? "border-white" : "border-transparent opacity-60"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => go(index + 1)} disabled={index === last} aria-label="الصورة التالية" className="min-h-11 min-w-11 rounded-full bg-white/15 text-2xl text-white disabled:opacity-30">‹</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
