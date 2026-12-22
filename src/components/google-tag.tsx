"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

const TAG_ID = "AW-768676181";

// Loads the Google Ads tag on shop pages only; admin pages are skipped.
export function GoogleTag() {
  const path = usePathname();
  if (path.startsWith("/admin")) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${TAG_ID}`} strategy="afterInteractive" />
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${TAG_ID}');`}
      </Script>
    </>
  );
}
