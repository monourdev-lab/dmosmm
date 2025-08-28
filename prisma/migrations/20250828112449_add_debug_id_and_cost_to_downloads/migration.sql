-- AlterTable
ALTER TABLE "public"."Download" ADD COLUMN     "costUsd" DOUBLE PRECISION,
ADD COLUMN     "debugId" TEXT,
ADD COLUMN     "fileName" TEXT,
ADD COLUMN     "fileSize" TEXT;

-- CreateTable
CREATE TABLE "public"."ExtensionToken" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lastUsed" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExtensionToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExtensionToken_token_key" ON "public"."ExtensionToken"("token");

-- CreateIndex
CREATE INDEX "ExtensionToken_token_idx" ON "public"."ExtensionToken"("token");

-- CreateIndex
CREATE INDEX "ExtensionToken_userId_idx" ON "public"."ExtensionToken"("userId");

-- CreateIndex
CREATE INDEX "ExtensionToken_expiresAt_idx" ON "public"."ExtensionToken"("expiresAt");

-- CreateIndex
CREATE INDEX "Download_debugId_idx" ON "public"."Download"("debugId");

-- CreateIndex
CREATE INDEX "Download_userId_createdAt_idx" ON "public"."Download"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."ExtensionToken" ADD CONSTRAINT "ExtensionToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
