"use client";

import { shareLink } from "@/lib/whatsapp";

interface ShareWhatsappButtonProps {
  lines: string[];
  label?: string;
}

// Opens WhatsApp with the message and this page's link; the person chooses who gets it.
// The link is built on click from origin + path only, so ad tracking parameters are not shared.
export function ShareWhatsappButton({ lines, label = "شارك عبر واتساب" }: ShareWhatsappButtonProps) {
  function share() {
    const url = `${window.location.origin}${window.location.pathname}`;
    window.open(shareLink(lines, url), "_blank", "noopener,noreferrer");
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-wa px-6 py-2 font-bold text-wa transition-colors hover:bg-wa hover:text-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
      </svg>
      {label}
    </button>
  );
}
