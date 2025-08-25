-- CreateEnum
CREATE TYPE "public"."CouponType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING', 'BUY_X_GET_Y');

-- CreateEnum
CREATE TYPE "public"."PromotionalType" AS ENUM ('DISCOUNT', 'FREE_SHIPPING', 'BUNDLE_DEAL', 'LOYALTY_REWARD', 'SEASONAL_SALE', 'FLASH_SALE');

-- CreateEnum
CREATE TYPE "public"."AnnouncementType" AS ENUM ('INFO', 'WARNING', 'SUCCESS', 'ERROR', 'MAINTENANCE', 'UPDATE', 'PROMOTION');

-- CreateEnum
CREATE TYPE "public"."AnnouncementPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "public"."SecurityEventType" AS ENUM ('LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGIN_BLOCKED', 'RATE_LIMIT_EXCEEDED', 'RATE_LIMIT_BLOCKED', 'IP_BLOCKED', 'SUSPICIOUS_ACTIVITY', 'BRUTE_FORCE_DETECTED', 'CSRF_VIOLATION', 'XSS_ATTEMPT', 'SQL_INJECTION_ATTEMPT', 'FILE_ACCESS_VIOLATION', 'UNAUTHORIZED_ACCESS', 'ADMIN_ACTION', 'PASSWORD_CHANGED', 'ACCOUNT_LOCKED', 'SESSION_HIJACK_ATTEMPT', 'API_ABUSE', 'MALICIOUS_REQUEST');

-- CreateEnum
CREATE TYPE "public"."SecuritySeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "public"."ErrorLevel" AS ENUM ('DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "public"."ActivityType" ADD VALUE 'COUPON_APPLIED';
ALTER TYPE "public"."ActivityType" ADD VALUE 'COUPON_CREATED';

-- DropForeignKey
ALTER TABLE "public"."AdminLog" DROP CONSTRAINT "AdminLog_adminId_fkey";

-- AlterTable
ALTER TABLE "public"."AdminLog" ALTER COLUMN "adminId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."MarketplaceOrder" ADD COLUMN     "couponId" TEXT,
ADD COLUMN     "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "finalAmount" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "public"."Coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "type" "public"."CouponType" NOT NULL DEFAULT 'PERCENTAGE',
    "value" DOUBLE PRECISION NOT NULL,
    "minOrderAmount" DOUBLE PRECISION,
    "maxDiscount" DOUBLE PRECISION,
    "usageLimit" INTEGER,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "userLimit" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "applicableProducts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "applicableCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CouponUsage" (
    "id" TEXT NOT NULL,
    "couponId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "discount" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PromotionalCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "public"."PromotionalType" NOT NULL DEFAULT 'DISCOUNT',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "conditions" JSONB,
    "rewards" JSONB,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "budgetLimit" DOUBLE PRECISION,
    "budgetUsed" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromotionalCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."security_events" (
    "id" TEXT NOT NULL,
    "eventType" "public"."SecurityEventType" NOT NULL,
    "severity" "public"."SecuritySeverity" NOT NULL DEFAULT 'MEDIUM',
    "userId" TEXT,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "resource" TEXT,
    "action" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."error_logs" (
    "id" TEXT NOT NULL,
    "level" "public"."ErrorLevel" NOT NULL DEFAULT 'ERROR',
    "message" TEXT NOT NULL,
    "code" TEXT,
    "statusCode" INTEGER,
    "userId" TEXT,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "stack" TEXT,
    "details" JSONB,
    "severity" "public"."SecuritySeverity" NOT NULL DEFAULT 'MEDIUM',
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "error_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ip_blacklist" (
    "id" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "blockedUntil" TIMESTAMP(3),
    "adminId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastAttempt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ip_blacklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."password_history" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."security_config" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastModified" TIMESTAMP(3) NOT NULL,
    "modifiedBy" TEXT,
    "validationRules" JSONB,

    CONSTRAINT "security_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."security_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastActivity" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,

    CONSTRAINT "security_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."announcements" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" "public"."AnnouncementType" NOT NULL DEFAULT 'INFO',
    "priority" "public"."AnnouncementPriority" NOT NULL DEFAULT 'MEDIUM',
    "targetRole" "public"."Role",
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "publishAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "clickCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "public"."Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_code_idx" ON "public"."Coupon"("code");

-- CreateIndex
CREATE INDEX "Coupon_isActive_idx" ON "public"."Coupon"("isActive");

-- CreateIndex
CREATE INDEX "Coupon_startDate_endDate_idx" ON "public"."Coupon"("startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "CouponUsage_orderId_key" ON "public"."CouponUsage"("orderId");

-- CreateIndex
CREATE INDEX "CouponUsage_couponId_idx" ON "public"."CouponUsage"("couponId");

-- CreateIndex
CREATE INDEX "CouponUsage_userId_idx" ON "public"."CouponUsage"("userId");

-- CreateIndex
CREATE INDEX "CouponUsage_createdAt_idx" ON "public"."CouponUsage"("createdAt");

-- CreateIndex
CREATE INDEX "PromotionalCampaign_isActive_idx" ON "public"."PromotionalCampaign"("isActive");

-- CreateIndex
CREATE INDEX "PromotionalCampaign_startDate_endDate_idx" ON "public"."PromotionalCampaign"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "PromotionalCampaign_priority_idx" ON "public"."PromotionalCampaign"("priority");

-- CreateIndex
CREATE INDEX "security_events_eventType_idx" ON "public"."security_events"("eventType");

-- CreateIndex
CREATE INDEX "security_events_severity_idx" ON "public"."security_events"("severity");

-- CreateIndex
CREATE INDEX "security_events_ipAddress_idx" ON "public"."security_events"("ipAddress");

-- CreateIndex
CREATE INDEX "security_events_createdAt_idx" ON "public"."security_events"("createdAt");

-- CreateIndex
CREATE INDEX "security_events_userId_idx" ON "public"."security_events"("userId");

-- CreateIndex
CREATE INDEX "error_logs_level_idx" ON "public"."error_logs"("level");

-- CreateIndex
CREATE INDEX "error_logs_severity_idx" ON "public"."error_logs"("severity");

-- CreateIndex
CREATE INDEX "error_logs_endpoint_idx" ON "public"."error_logs"("endpoint");

-- CreateIndex
CREATE INDEX "error_logs_createdAt_idx" ON "public"."error_logs"("createdAt");

-- CreateIndex
CREATE INDEX "error_logs_resolved_idx" ON "public"."error_logs"("resolved");

-- CreateIndex
CREATE UNIQUE INDEX "ip_blacklist_ipAddress_key" ON "public"."ip_blacklist"("ipAddress");

-- CreateIndex
CREATE INDEX "ip_blacklist_ipAddress_idx" ON "public"."ip_blacklist"("ipAddress");

-- CreateIndex
CREATE INDEX "ip_blacklist_isActive_idx" ON "public"."ip_blacklist"("isActive");

-- CreateIndex
CREATE INDEX "ip_blacklist_blockedUntil_idx" ON "public"."ip_blacklist"("blockedUntil");

-- CreateIndex
CREATE INDEX "password_history_userId_idx" ON "public"."password_history"("userId");

-- CreateIndex
CREATE INDEX "password_history_createdAt_idx" ON "public"."password_history"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "security_config_key_key" ON "public"."security_config"("key");

-- CreateIndex
CREATE INDEX "security_config_category_idx" ON "public"."security_config"("category");

-- CreateIndex
CREATE INDEX "security_config_isActive_idx" ON "public"."security_config"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "security_sessions_sessionToken_key" ON "public"."security_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "security_sessions_userId_idx" ON "public"."security_sessions"("userId");

-- CreateIndex
CREATE INDEX "security_sessions_sessionToken_idx" ON "public"."security_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "security_sessions_isActive_idx" ON "public"."security_sessions"("isActive");

-- CreateIndex
CREATE INDEX "security_sessions_expiresAt_idx" ON "public"."security_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "announcements_type_idx" ON "public"."announcements"("type");

-- CreateIndex
CREATE INDEX "announcements_priority_idx" ON "public"."announcements"("priority");

-- CreateIndex
CREATE INDEX "announcements_isActive_idx" ON "public"."announcements"("isActive");

-- CreateIndex
CREATE INDEX "announcements_publishAt_idx" ON "public"."announcements"("publishAt");

-- CreateIndex
CREATE INDEX "announcements_expiresAt_idx" ON "public"."announcements"("expiresAt");

-- AddForeignKey
ALTER TABLE "public"."AdminLog" ADD CONSTRAINT "AdminLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."MarketplaceOrder" ADD CONSTRAINT "MarketplaceOrder_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "public"."Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CouponUsage" ADD CONSTRAINT "CouponUsage_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "public"."Coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CouponUsage" ADD CONSTRAINT "CouponUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."security_events" ADD CONSTRAINT "security_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."error_logs" ADD CONSTRAINT "error_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ip_blacklist" ADD CONSTRAINT "ip_blacklist_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."password_history" ADD CONSTRAINT "password_history_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."security_sessions" ADD CONSTRAINT "security_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."announcements" ADD CONSTRAINT "announcements_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
