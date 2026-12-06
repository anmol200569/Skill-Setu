import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { config } from '../config';
import { getPrismaClient } from '../lib/prisma';

const memoryEmbeddingCache = new Map<string, number[]>();

export function clearEmbeddingCache(): void {
  memoryEmbeddingCache.clear();
}

export function buildEmbeddingCacheKey(text: string, modelName: string): string {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return crypto.createHash('sha256').update(`${modelName}:${normalized}`).digest('hex');
}

export function computeCosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, dot / denom));
}

/**
 * Deterministic lexical cosine similarity fallback when Gemini embeddings are unavailable.
 */
export function computeLexicalCosineSimilarity(textA: string, textB: string): number {
  const tokenize = (input: string) =>
    input
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);

  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, countA] of freqA.entries()) {
    normA += countA * countA;
    const countB = freqB.get(term) || 0;
    if (countB > 0) dot += countA * countB;
  }
  for (const countB of freqB.values()) {
    normB += countB * countB;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.min(1, dot / denom) : 0;
}

async function readCachedEmbeddingFromDb(cacheKey: string): Promise<number[] | null> {
  try {
    const client = getPrismaClient();
    const rows = await client.$queryRaw<Array<{ embedding: unknown }>>`
      SELECT embedding FROM embedding_cache WHERE cache_key = ${cacheKey} LIMIT 1
    `;
    const vec = rows?.[0]?.embedding;
    if (Array.isArray(vec) && vec.length > 0 && typeof vec[0] === 'number') {
      return vec as number[];
    }
    return null;
  } catch {
    return null;
  }
}

async function writeCachedEmbeddingToDb(
  cacheKey: string,
  modelName: string,
  embedding: number[]
): Promise<void> {
  try {
    const client = getPrismaClient();
    const jsonPayload = JSON.stringify(embedding);
    await client.$executeRaw`
      INSERT INTO embedding_cache (cache_key, model_name, embedding, updated_at)
      VALUES (${cacheKey}, ${modelName}, ${jsonPayload}::jsonb, NOW())
      ON CONFLICT (cache_key)
      DO UPDATE SET embedding = ${jsonPayload}::jsonb, updated_at = NOW()
    `;
  } catch {
    // Fail open if embedding_cache table is not yet created
  }
}

let cachedEmbedClient: GoogleGenAI | null = null;

/**
 * Generates or retrieves a cached text embedding via Gemini's embedding model (`gemini-embedding-001`),
 * returning null cleanly if unconfigured or unavailable so callers use the lexical fallback.
 */
export async function getOrCreateEmbedding(
  text: string,
  options?: {
    client?: Pick<GoogleGenAI, 'models'>;
    bypassTestGuard?: boolean;
  }
): Promise<number[] | null> {
  const modelName = config.gemini.embeddingModel || 'gemini-embedding-001';
  const cacheKey = buildEmbeddingCacheKey(text, modelName);

  const memHit = memoryEmbeddingCache.get(cacheKey);
  if (memHit) return memHit;

  const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
  if (!isTest || options?.bypassTestGuard) {
    const dbHit = await readCachedEmbeddingFromDb(cacheKey);
    if (dbHit) {
      memoryEmbeddingCache.set(cacheKey, dbHit);
      return dbHit;
    }
  }

  if (isTest && !options?.bypassTestGuard && !options?.client) {
    return null;
  }

  let client: Pick<GoogleGenAI, 'models'> | null = options?.client || null;
  if (!client) {
    if (!config.gemini.apiKey || config.gemini.apiKey === 'your-gemini-api-key') {
      return null;
    }
    if (!cachedEmbedClient) {
      cachedEmbedClient = new GoogleGenAI({ apiKey: config.gemini.apiKey });
    }
    client = cachedEmbedClient;
  }

  try {
    const response = await Promise.race([
      client.models.embedContent({
        model: modelName,
        contents: text.slice(0, 2000),
        config: { outputDimensionality: 256 }
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini embedding timeout')), 4000)
      )
    ]);

    const values = response.embeddings?.[0]?.values;
    if (!Array.isArray(values) || values.length === 0) {
      return null;
    }

    memoryEmbeddingCache.set(cacheKey, values);
    if (!isTest || options?.bypassTestGuard) {
      await writeCachedEmbeddingToDb(cacheKey, modelName, values);
    }
    return values;
  } catch (err: any) {
    console.warn('[Embeddings] Fallback to non-embedding similarity:', err?.message || err);
    return null;
  }
}

/**
 * Computes normalized semantic similarity in [0, 1] between two texts using cached
 * Gemini embeddings when available, or deterministic lexical cosine similarity otherwise.
 */
export async function computeSemanticSimilarity(
  textA: string,
  textB: string,
  options?: { client?: Pick<GoogleGenAI, 'models'>; bypassTestGuard?: boolean }
): Promise<{ similarity: number; usedEmbeddings: boolean }> {
  const [vecA, vecB] = await Promise.all([
    getOrCreateEmbedding(textA, options),
    getOrCreateEmbedding(textB, options)
  ]);

  if (vecA && vecB) {
    const cosine = computeCosineSimilarity(vecA, vecB);
    return { similarity: Math.max(0, Math.min(1, cosine)), usedEmbeddings: true };
  }

  return {
    similarity: computeLexicalCosineSimilarity(textA, textB),
    usedEmbeddings: false
  };
}
