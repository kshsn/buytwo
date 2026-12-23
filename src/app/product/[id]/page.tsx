import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AddToCart } from "@/components/add-to-cart";
import { GridSkeleton } from "@/components/grid-skeleton";
import { RelatedProducts } from "@/components/related-products";
import { ProductDetails } from "@/components/product-details";
import { RatingStars } from "@/components/rating-stars";
import { ProductGallery } from "@/components/product-gallery";
import { ReturnPolicy } from "@/components/return-policy";
import { ShareWhatsappButton } from "@/components/share-whatsapp-button";
import { SizeGuide } from "@/components/size-guide";
import { formatPrice } from "@/lib/money";
import { productInquiryMessage, productShareLines, whatsappLink } from "@/lib/whatsapp";
import { getDb } from "@/server/db";
import { getProductPage, relatedProducts, rulesFromEnv } from "@/server/storefront";

interface Props {
  params: Promise<{ id: string }>;
}

async function ProductContent({ params }: Props) {
  await connection();
  const { id } = await params;
  const rules = rulesFromEnv();
  const p = await getProductPage(getDb(), id, rules);
  if (!p) notFound(); // hidden, removed or unknown: Arabic "not available" page
  const related = await relatedProducts(getDb(), p.id, p.category, rules);
  const ask = whatsappLink(process.env.WHATSAPP_NUMBER, productInquiryMessage({ title: p.title, code: p.code, price: formatPrice(p.singleCents) }));

  return (
    <>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ProductGallery images={p.images} alt={p.title} />

      <div className="min-w-0 space-y-4 rounded-2xl bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-bold">{p.title}</h1>
        <p className="text-sm text-muted">رمز المنتج: <bdi className="font-mono">{p.code}</bdi></p>
        {p.rating !== null && <RatingStars rating={p.rating} count={p.reviewCount} />}
        <div>
          <p className="flex flex-wrap items-center gap-2 text-3xl font-extrabold text-brand">
            {formatPrice(p.singleCents)}
            {p.oldSingleCents !== null && <del className="text-lg font-normal text-muted">{formatPrice(p.oldSingleCents)}</del>}
            {p.discountPct !== null && <span className="rounded bg-brand px-2 py-0.5 text-sm font-bold text-white">-{p.discountPct}%</span>}
          </p>
          <p className="text-sm">أضف قطعة ثانية أو أكثر: كل قطعة إضافية بـ <strong>{formatPrice(p.multiCents)}</strong></p>
          <p className="text-sm text-muted">الشحن 37.50 ر.س للطلب الواحد · الأسعار بالريال السعودي</p>
        </div>

        <AddToCart productId={p.id} title={p.title} image={p.images[0] ?? null} code={p.code} sizes={p.sizes} singleCents={p.singleCents} multiCents={p.multiCents} />

        {ask && (
          <a href={ask} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center rounded-full border-2 border-wa px-6 py-2 font-bold text-wa transition-colors hover:bg-wa hover:text-white">اسأل عن هذا المنتج عبر واتساب</a>
        )}

        <ShareWhatsappButton lines={productShareLines({ title: p.title, price: formatPrice(p.singleCents) })} label="شارك هذا المنتج عبر واتساب" />

        <SizeGuide category={p.category} />

        <ul className="space-y-1 rounded bg-brand-tint p-3 text-sm">
          <li>التوصيل إلى اليمن خلال أسبوع من تأكيد الدفع</li>
          <li><ReturnPolicy /></li>
        </ul>
      </div>
    </div>
    <ProductDetails bullets={p.bullets} specs={p.specs} />
    <RelatedProducts items={related} />
    </>
  );
}

export default function ProductPage(props: Props) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
