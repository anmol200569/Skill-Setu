-- Persistent distributed rate limit & daily quota counters for Skill Setu.
-- Run this script once in the Supabase SQL Editor (or PostgreSQL) BEFORE deploying
-- the application so multi-instance Vercel serverless functions share AI rate limits
-- and daily quotas accurately.
--
-- Note: This table is intentionally managed via Prisma $queryRaw / $executeRaw rather
-- than prisma/schema.prisma. If the table does not exist yet, the API logs a warning
-- and fails open by falling back to the in-memory limiter.

CREATE TABLE IF NOT EXISTS rate_limit_counters (
  limit_key     TEXT NOT NULL,
  window_start  TIMESTAMPTZ NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (limit_key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_counters_expires_at
  ON rate_limit_counters (expires_at);
