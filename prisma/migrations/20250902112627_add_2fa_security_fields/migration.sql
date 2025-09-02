-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "backupCodes" JSONB,
ADD COLUMN     "lastPasswordChange" TIMESTAMP(3),
ADD COLUMN     "securitySettings" JSONB,
ADD COLUMN     "tempTwoFactorSecret" TEXT,
ADD COLUMN     "twoFactorEnabled" BOOLEAN DEFAULT false,
ADD COLUMN     "twoFactorEnabledAt" TIMESTAMP(3),
ADD COLUMN     "twoFactorSecret" TEXT,
ADD COLUMN     "twoFactorSetupStarted" TIMESTAMP(3);
