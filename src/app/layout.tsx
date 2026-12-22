import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Suspense } from "react";
import { AttributionCapture } from "@/components/attribution-capture";
import { GoogleTag } from "@/components/google-tag";
import { HowItWorks } from "@/components/how-it-works";
import { MiniCartBar } from "@/components/mini-cart-bar";
import { PageTracker } from "@/components/page-tracker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppButton } from "@/components/whatsapp-button";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "gatehub — تسوّق من مصر ونوصّل إلى اليمن",
  description: "تسوّق ملابس النساء والأطفال من مصر ونوصّلها لك إلى اليمن خلال أسبوع من تأكيد الدفع.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <AttributionCapture />
        <Suspense fallback={null}>
          <GoogleTag />
        </Suspense>
        <Suspense fallback={null}>
          <PageTracker />
        </Suspense>
        <SiteHeader />
        <main className="page-in mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 md:pb-6">{children}</main>
        <HowItWorks />
        <SiteFooter />
        <Suspense fallback={null}>
          <MiniCartBar />
        </Suspense>
        <Suspense fallback={null}>
          <WhatsAppButton />
        </Suspense>
      </body>
    </html>
  );
}
