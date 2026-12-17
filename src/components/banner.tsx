import { connection } from "next/server";
import { activeBanner, parseBanners } from "@/lib/banners";
import { cairoDate } from "@/server/rates";

// Seasonal banner (Ramadan, Eid, back to school) from config, by date.
// Renders nothing, and takes no space, when no banner is active.
export async function Banner() {
  await connection();
  const b = activeBanner(parseBanners(process.env.BANNERS ?? "[]"), cairoDate(new Date()));
  if (!b) return null;
  return (
    <div className="mb-4 rounded bg-brand-dark px-4 py-3 text-center text-lg font-bold text-white" role="note">
      {b.text}
    </div>
  );
}
