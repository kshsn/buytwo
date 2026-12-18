-- Rating, reviews, old price and description lines from the source product page.
ALTER TABLE "Product" ADD COLUMN "rating" DECIMAL(3,2);
ALTER TABLE "Product" ADD COLUMN "reviewCount" INTEGER;
ALTER TABLE "Product" ADD COLUMN "listPriceEgp" DECIMAL(12,2);
ALTER TABLE "Product" ADD COLUMN "discountPct" INTEGER;
ALTER TABLE "Product" ADD COLUMN "bullets" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Product" ADD COLUMN "specs" JSONB;
ALTER TABLE "Product" ADD COLUMN "enrichedAt" TIMESTAMP(3);
CREATE INDEX "Product_discountPct_idx" ON "Product"("discountPct");
CREATE INDEX "Product_rating_idx" ON "Product"("rating");
