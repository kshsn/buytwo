"use client";

import { useState, type MouseEvent } from "react";
import { ImageLightbox } from "./image-lightbox";
import { ProductImage } from "./product-image";

interface ProductGalleryProps {
  images: string[];
  alt: string;
}

// Big photo with a hover magnifier on desktop, a row of every angle underneath,
// and a full-screen viewer with zoom when you click or tap the photo.
export function ProductGallery({ images, alt }: ProductGalleryProps) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [hover, setHover] = useState(false);

  const track = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  if (images.length === 0) return <ProductImage src={null} alt={alt} className="aspect-[3/4] w-full rounded border border-line" />;

  return (
    <div className="min-w-0 space-y-2">
      <button
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onMouseMove={track}
        aria-label="تكبير الصورة"
        className="relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden rounded border border-line bg-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[index]}
          alt={alt}
          style={{ transformOrigin: origin }}
          className={`h-full w-full object-contain transition-transform duration-150 ${hover ? "md:scale-[2.2]" : ""}`}
        />
        <span className="absolute bottom-2 start-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">اضغط للتكبير</span>
      </button>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`الصورة ${i + 1}`}
                aria-current={i === index}
                className={`block h-20 w-16 overflow-hidden rounded border-2 ${i === index ? "border-brand" : "border-line"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <ImageLightbox images={images} alt={alt} start={index} onClose={() => setOpen(false)} />}
    </div>
  );
}
