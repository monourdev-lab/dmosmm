-- Add price history tracking table
CREATE TABLE "SitePriceHistory" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "siteName" TEXT NOT NULL,
    "price" INTEGER NOT NULL, -- Price in credits
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,

    CONSTRAINT "SitePriceHistory_pkey" PRIMARY KEY ("id")
);

-- Add user price alerts table
CREATE TABLE "PriceAlert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "siteName" TEXT NOT NULL,
    "targetPrice" INTEGER NOT NULL, -- Alert when price drops to this or below
    "currentPrice" INTEGER NOT NULL, -- Track current price when alert was created
    "alertType" TEXT NOT NULL DEFAULT 'PRICE_DROP', -- PRICE_DROP, PRICE_INCREASE, PRICE_EXACT
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isTriggered" BOOLEAN NOT NULL DEFAULT false,
    "triggeredAt" TIMESTAMP(3),
    "notificationSent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id")
);

-- Add user notification preferences
CREATE TABLE "UserNotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailAlerts" BOOLEAN NOT NULL DEFAULT true,
    "inAppAlerts" BOOLEAN NOT NULL DEFAULT true,
    "pushAlerts" BOOLEAN NOT NULL DEFAULT false,
    "alertFrequency" TEXT NOT NULL DEFAULT 'IMMEDIATE', -- IMMEDIATE, DAILY, WEEKLY
    "quietHoursStart" INTEGER, -- Hour (0-23) when quiet hours start
    "quietHoursEnd" INTEGER, -- Hour (0-23) when quiet hours end
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserNotificationPreference_pkey" PRIMARY KEY ("id")
);

-- Add alert notifications log
CREATE TABLE "AlertNotification" (
    "id" TEXT NOT NULL,
    "priceAlertId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL, -- EMAIL, IN_APP, PUSH
    "status" TEXT NOT NULL, -- SENT, FAILED, PENDING
    "sentAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertNotification_pkey" PRIMARY KEY ("id")
);

-- Create indexes for better performance
CREATE INDEX "SitePriceHistory_siteId_recordedAt_idx" ON "SitePriceHistory"("siteId", "recordedAt" DESC);
CREATE INDEX "SitePriceHistory_siteName_recordedAt_idx" ON "SitePriceHistory"("siteName", "recordedAt" DESC);
CREATE INDEX "PriceAlert_userId_isActive_idx" ON "PriceAlert"("userId", "isActive");
CREATE INDEX "PriceAlert_siteId_isActive_idx" ON "PriceAlert"("siteId", "isActive");
CREATE INDEX "PriceAlert_isActive_isTriggered_idx" ON "PriceAlert"("isActive", "isTriggered");
CREATE UNIQUE INDEX "UserNotificationPreference_userId_key" ON "UserNotificationPreference"("userId");
CREATE INDEX "AlertNotification_priceAlertId_idx" ON "AlertNotification"("priceAlertId");
CREATE INDEX "AlertNotification_userId_status_idx" ON "AlertNotification"("userId", "status");

-- Add foreign key constraints
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserNotificationPreference" ADD CONSTRAINT "UserNotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AlertNotification" ADD CONSTRAINT "AlertNotification_priceAlertId_fkey" FOREIGN KEY ("priceAlertId") REFERENCES "PriceAlert"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AlertNotification" ADD CONSTRAINT "AlertNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
