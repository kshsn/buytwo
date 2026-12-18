import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AddToCart } from "@/components/add-to-cart";
import { GridSkeleton } from "@/components/grid-skeleton";
import { ProductImage } from "@/components/product-image";
import { ReturnPolicy } from "@/components/return-policy";
import { SizeGuide } from "@/components/size-guide";
import { formatUsd } from "@/lib/money";
import { getDb } from "@/server/db";
import { getProductPage, rulesFromEnv } from "@/server/storefront";

interface Props {
  params: Promise<{ id: string }>;
}

async function ProductContent({ params }: Props) {
  await connection();
  const { id } = await params;
  const p = await getProductPage(getDb(), id, rulesFromEnv());
  if (!p) notFound(); // hidden, removed or unknown: Arabic "not available" page

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-2">
        <ProductImage src={p.images[0] ?? null} alt={p.title} className="aspect-[3/4] w-full rounded border border-line" />
        {p.images.length > 1 && (
          <ul className="flex gap-2 overflow-x-auto">
            {p.images.slice(1, 6).map((src) => (
              <li key={src} className="h-20 w-16 shrink-0">
                <ProductImage src={src} alt={p.title} className="h-20 w-16 rounded border border-line" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{p.title}</h1>
        <p className="text-sm text-muted">رمز المنتج: <bdi className="font-mono">{p.code}</bdi></p>
        <div>
          <p className="text-3xl font-extrabold text-brand">{formatUsd(p.singleCents)}</p>
          <p className="text-sm">عند طلب قطعتين أو أكثر: <strong>{formatUsd(p.multiCents)}</strong> للقطعة</p>
          <p className="text-sm text-muted">الشحن 10$ للطلب الواحد · الأسعار بالدولار الأمريكي</p>
        </div>

        <AddToCart productId={p.id} title={p.title} image={p.images[0] ?? null} code={p.code} sizes={p.sizes} singleCents={p.singleCents} multiCents={p.multiCents} />

        <SizeGuide category={p.category} />

        <ul className="space-y-1 rounded bg-brand-tint p-3 text-sm">
          <li>التوصيل إلى اليمن خلال أسبوع من تأكيد الدفع</li>
          <li><ReturnPolicy /></li>
        </ul>
      </div>
    </div>
  );
}

export default function ProductPage(props: Props) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <ProductContent {...props} />
    </Suspense>
  );
}
