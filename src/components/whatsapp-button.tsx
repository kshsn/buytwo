import { connection } from "next/server";
import { GREETING, whatsappLink } from "@/lib/whatsapp";

// Floating click-to-chat button on every page. Reads the number at request time.
export async function WhatsAppButton() {
  await connection();
  const link = whatsappLink(process.env.WHATSAPP_NUMBER, GREETING);
  if (!link) {
    console.error("WHATSAPP_NUMBER is missing or invalid: WhatsApp button hidden");
    return null;
  }
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل عبر واتساب"
      className="fixed bottom-24 left-6 z-50 md:bottom-6 flex h-14 items-center gap-2 rounded-full bg-wa px-5 font-bold text-white shadow-lg"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 18.8z" />
        <path d="M9 9.5c.3 2 2.2 3.9 4.5 4.5l1.3-1.2-1.8-1-.8.6c-.8-.4-1.5-1.1-1.9-1.9l.6-.8-1-1.8z" />
      </svg>
      واتساب
    </a>
  );
}
