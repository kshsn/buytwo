-- Anonymous visitor steps for the admin funnel page.
CREATE TABLE "TrackEvent" (
    "id" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "path" TEXT,
    "detail" TEXT,
    "adSource" TEXT,
    "adCampaignId" TEXT,
    "adSetId" TEXT,
    "adId" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TrackEvent_at_idx" ON "TrackEvent"("at");
CREATE INDEX "TrackEvent_visitor_idx" ON "TrackEvent"("visitor");
