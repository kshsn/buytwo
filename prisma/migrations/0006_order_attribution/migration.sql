-- Which paid campaign, ad set and ad an order came from (null for direct visitors).
ALTER TABLE "Order" ADD COLUMN "adSource" TEXT;
ALTER TABLE "Order" ADD COLUMN "adCampaignId" TEXT;
ALTER TABLE "Order" ADD COLUMN "adSetId" TEXT;
ALTER TABLE "Order" ADD COLUMN "adId" TEXT;
CREATE INDEX "Order_adCampaignId_idx" ON "Order"("adCampaignId");
