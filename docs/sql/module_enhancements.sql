-- Optional persistence tables for Module 1 (previousTraining) and Module 4 (Gemini embedding cache).
-- Run this script in Supabase SQL Editor / PostgreSQL before deploying if you want persistent
-- PostgreSQL caching for course/skill embeddings and dedicated previous-training storage.
-- No pgvector extension or schema.prisma changes required (plain JSONB float array).

CREATE TABLE IF NOT EXISTS embedding_cache (
  cache_key   TEXT PRIMARY KEY,
  model_name  TEXT NOT NULL,
  embedding   JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_embedding_cache_model_name
  ON embedding_cache (model_name);

CREATE TABLE IF NOT EXISTS profile_extras (
  user_id           TEXT PRIMARY KEY,
  previous_training TEXT NOT NULL DEFAULT '',
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
