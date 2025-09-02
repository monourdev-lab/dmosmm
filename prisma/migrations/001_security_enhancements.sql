-- Security enhancements migration
-- Creates tables for file access logging and enhanced security monitoring

-- File Access Log table
CREATE TABLE IF NOT EXISTS "FileAccessLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fileId" TEXT,
    "imageId" TEXT,
    "source" TEXT,
    "action" TEXT NOT NULL, -- VIEW, DOWNLOAD, REDOWNLOAD, PREVIEW
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT,
    "sessionId" TEXT,
    "metadata" TEXT, -- JSON string for additional data
    "success" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FileAccessLog_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FileAccessLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- Security Event Log table (enhanced)
CREATE TABLE IF NOT EXISTS "SecurityEvent" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL, -- RATE_LIMIT_EXCEEDED, INVALID_INPUT, SUSPICIOUS_ACTIVITY, etc.
    "severity" TEXT NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    "userEmail" TEXT,
    "userId" TEXT,
    "ipAddress" TEXT NOT NULL,
    "userAgent" TEXT,
    "endpoint" TEXT,
    "details" TEXT, -- JSON string
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP,
    "resolvedBy" TEXT,
    "timestamp" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SecurityEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL
);

-- File Access Rate Limit table (for granular rate limiting)
CREATE TABLE IF NOT EXISTS "FileAccessRateLimit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "identifier" TEXT NOT NULL, -- combination of userId and action type
    "count" INTEGER NOT NULL DEFAULT 1,
    "windowStart" TIMESTAMP NOT NULL,
    "windowEnd" TIMESTAMP NOT NULL,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FileAccessRateLimit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FileAccessRateLimit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE,
    CONSTRAINT "FileAccessRateLimit_identifier_windowStart_key" UNIQUE("identifier", "windowStart")
);

-- CSRF Token table
CREATE TABLE IF NOT EXISTS "CsrfToken" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP NOT NULL,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CsrfToken_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CsrfToken_token_key" UNIQUE ("token"),
    CONSTRAINT "CsrfToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS "FileAccessLog_userId_createdAt_idx" ON "FileAccessLog"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "FileAccessLog_action_createdAt_idx" ON "FileAccessLog"("action", "createdAt");
CREATE INDEX IF NOT EXISTS "FileAccessLog_ipAddress_createdAt_idx" ON "FileAccessLog"("ipAddress", "createdAt");

CREATE INDEX IF NOT EXISTS "SecurityEvent_severity_timestamp_idx" ON "SecurityEvent"("severity", "timestamp");
CREATE INDEX IF NOT EXISTS "SecurityEvent_type_timestamp_idx" ON "SecurityEvent"("type", "timestamp");
CREATE INDEX IF NOT EXISTS "SecurityEvent_resolved_idx" ON "SecurityEvent"("resolved");

CREATE INDEX IF NOT EXISTS "FileAccessRateLimit_userId_windowEnd_idx" ON "FileAccessRateLimit"("userId", "windowEnd");
CREATE INDEX IF NOT EXISTS "FileAccessRateLimit_identifier_windowEnd_idx" ON "FileAccessRateLimit"("identifier", "windowEnd");

CREATE INDEX IF NOT EXISTS "CsrfToken_token_expiresAt_idx" ON "CsrfToken"("token", "expiresAt");
CREATE INDEX IF NOT EXISTS "CsrfToken_userId_expiresAt_idx" ON "CsrfToken"("userId", "expiresAt");
