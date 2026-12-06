import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const CLEANUP_PROBABILITY = 0.01;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const activeStores: Map<string, RateLimitRecord>[] = [];

export function resetRateLimiters(): void {
  for (const s of activeStores) {
    s.clear();
  }
}

function shouldSkipRateLimit(): boolean {
  if (process.env.ENFORCE_RATE_LIMIT_IN_TESTS === 'true') {
    return false;
  }
  return process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
}

function getMsUntilUtcMidnight(): number {
  const now = new Date();
  const nextMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0)
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}

function getStartOfUtcDay(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
}

export async function cleanupExpiredRateLimitRows(randomValue = Math.random()): Promise<boolean> {
  if (randomValue >= CLEANUP_PROBABILITY) return false;
  try {
    await prisma.$executeRaw`
      DELETE FROM rate_limit_counters
      WHERE expires_at < NOW()
    `;
    return true;
  } catch (err) {
    console.warn('[RateLimiter] Opportunistic cleanup skipped:', (err as Error)?.message || err);
    return false;
  }
}

async function incrementPostgresCounter(
  limitKey: string,
  windowMs: number
): Promise<{ count: number; retryAfterSeconds: number }> {
  const nowMs = Date.now();
  const windowStartMs = Math.floor(nowMs / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs);
  const expiresAt = new Date(windowStartMs + windowMs);

  const rows = await prisma.$queryRaw<Array<{ request_count: number | bigint }>>`
    INSERT INTO rate_limit_counters (limit_key, window_start, expires_at, request_count)
    VALUES (${limitKey}, ${windowStart}, ${expiresAt}, 1)
    ON CONFLICT (limit_key, window_start)
    DO UPDATE SET request_count = rate_limit_counters.request_count + 1
    RETURNING request_count
  `;

  const count = Number(rows?.[0]?.request_count);
  if (!Number.isFinite(count) || count <= 0) {
    throw new Error('Unexpected empty or invalid request_count from rate_limit_counters');
  }

  await cleanupExpiredRateLimitRows();

  return {
    count,
    retryAfterSeconds: Math.max(1, Math.ceil((windowStartMs + windowMs - nowMs) / 1000))
  };
}

function applyLimitResponse(params: {
  res: Response;
  next: NextFunction;
  count: number;
  maxRequests: number;
  retryAfterSeconds: number;
  limitHeader: string;
  remainingHeader: string;
  errorCode: string;
  message: string;
}): void {
  const {
    res,
    next,
    count,
    maxRequests,
    retryAfterSeconds,
    limitHeader,
    remainingHeader,
    errorCode,
    message
  } = params;

  res.setHeader(limitHeader, maxRequests);

  if (count > maxRequests) {
    res.setHeader('Retry-After', retryAfterSeconds);
    res.setHeader(remainingHeader, 0);
    res.status(429).json({
      error: errorCode,
      message,
      retryAfterSeconds
    });
    return;
  }

  res.setHeader(remainingHeader, Math.max(0, maxRequests - count));
  next();
}

export function createRateLimiter(options: {
  namespace?: string;
  windowMs: number;
  maxRequests: number;
  message?: string;
  persistent?: boolean;
}) {
  const {
    namespace = 'default',
    windowMs,
    maxRequests,
    message = 'Too many requests. Please slow down.',
    persistent = false
  } = options;
  const store = new Map<string, RateLimitRecord>();
  activeStores.push(store);

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (shouldSkipRateLimit()) {
      next();
      return;
    }

    const identity = req.user?.id || req.ip || 'anonymous';
    const key = `${namespace}:${identity}`;

    if (persistent) {
      try {
        const result = await incrementPostgresCounter(key, windowMs);
        applyLimitResponse({
          res,
          next,
          count: result.count,
          maxRequests,
          retryAfterSeconds: result.retryAfterSeconds,
          limitHeader: 'X-RateLimit-Limit',
          remainingHeader: 'X-RateLimit-Remaining',
          errorCode: 'TooManyRequests',
          message
        });
        return;
      } catch (err) {
        console.warn(
          `[RateLimiter] Postgres store unavailable for "${namespace}", falling back to in-memory limiter:`,
          (err as Error)?.message || err
        );
      }
    }

    try {
      const now = Date.now();
      let record = store.get(key);

      if (!record || now > record.resetTime) {
        record = {
          count: 1,
          resetTime: now + windowMs
        };
        store.set(key, record);
      } else if (record.count >= maxRequests) {
        applyLimitResponse({
          res,
          next,
          count: maxRequests + 1,
          maxRequests,
          retryAfterSeconds: Math.max(1, Math.ceil((record.resetTime - now) / 1000)),
          limitHeader: 'X-RateLimit-Limit',
          remainingHeader: 'X-RateLimit-Remaining',
          errorCode: 'TooManyRequests',
          message
        });
        return;
      } else {
        record.count += 1;
      }

      applyLimitResponse({
        res,
        next,
        count: record.count,
        maxRequests,
        retryAfterSeconds: Math.max(1, Math.ceil((record.resetTime - now) / 1000)),
        limitHeader: 'X-RateLimit-Limit',
        remainingHeader: 'X-RateLimit-Remaining',
        errorCode: 'TooManyRequests',
        message
      });
    } catch (fallbackErr) {
      console.warn('[RateLimiter] Unexpected in-memory limiter error, failing open:', fallbackErr);
      next();
    }
  };
}

export function createDailyAiCapLimiter(options: {
  namespace: string;
  dailyMax: number;
  message: string;
  fetchPersistedUsageCount?: (userId: string, since: Date) => Promise<number>;
  persistent?: boolean;
}) {
  const {
    namespace,
    dailyMax,
    message,
    fetchPersistedUsageCount,
    persistent = true
  } = options;
  const dailyStore = new Map<string, RateLimitRecord>();
  activeStores.push(dailyStore);

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (shouldSkipRateLimit()) {
      next();
      return;
    }

    const userId = req.user?.id;
    const identity = userId || req.ip || 'anonymous';
    const pgKey = `${namespace}:${identity}`;

    if (persistent) {
      try {
        const result = await incrementPostgresCounter(pgKey, ONE_DAY_MS);
        applyLimitResponse({
          res,
          next,
          count: result.count,
          maxRequests: dailyMax,
          retryAfterSeconds: result.retryAfterSeconds,
          limitHeader: 'X-DailyLimit-Limit',
          remainingHeader: 'X-DailyLimit-Remaining',
          errorCode: 'DailyLimitExceeded',
          message
        });
        return;
      } catch (err) {
        console.warn(
          `[RateLimiter] Postgres daily store unavailable for "${namespace}", falling back to in-memory limiter:`,
          (err as Error)?.message || err
        );
      }
    }

    try {
      const utcDayKey = getStartOfUtcDay().toISOString().slice(0, 10);
      const key = `${namespace}:${utcDayKey}:${identity}`;
      const now = Date.now();

      let record = dailyStore.get(key);
      if (!record || now > record.resetTime) {
        let initialCount = 0;
        if (userId && fetchPersistedUsageCount) {
          try {
            initialCount = await fetchPersistedUsageCount(userId, getStartOfUtcDay());
          } catch {
            // Fail open to 0 if DB count lookup is unavailable
          }
        }
        record = {
          count: initialCount,
          resetTime: now + getMsUntilUtcMidnight()
        };
        dailyStore.set(key, record);
      }

      if (record.count >= dailyMax) {
        applyLimitResponse({
          res,
          next,
          count: dailyMax + 1,
          maxRequests: dailyMax,
          retryAfterSeconds: Math.max(1, Math.ceil((record.resetTime - now) / 1000)),
          limitHeader: 'X-DailyLimit-Limit',
          remainingHeader: 'X-DailyLimit-Remaining',
          errorCode: 'DailyLimitExceeded',
          message
        });
        return;
      }

      record.count += 1;
      applyLimitResponse({
        res,
        next,
        count: record.count,
        maxRequests: dailyMax,
        retryAfterSeconds: Math.max(1, Math.ceil((record.resetTime - now) / 1000)),
        limitHeader: 'X-DailyLimit-Limit',
        remainingHeader: 'X-DailyLimit-Remaining',
        errorCode: 'DailyLimitExceeded',
        message
      });
    } catch (fallbackErr) {
      console.warn('[RateLimiter] Unexpected daily fallback error, failing open:', fallbackErr);
      next();
    }
  };
}

export const generalRateLimiter = createRateLimiter({
  namespace: 'general',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 120
});

export const aiRateLimiter = createRateLimiter({
  namespace: 'ai-general',
  windowMs: 60 * 1000,
  maxRequests: 15,
  message: 'AI processing rate limit reached. Please wait a minute before sending another AI query.',
  persistent: true
});

export const aiMentorRateLimiter = createRateLimiter({
  namespace: 'ai-mentor-min',
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'You are sending messages to AI Mentor too quickly. Please wait a minute and try again.',
  persistent: true
});

export const aiMentorDailyCap = createDailyAiCapLimiter({
  namespace: 'ai-mentor-day',
  dailyMax: 40,
  message:
    'You have reached your daily AI Mentor limit (40 questions/day). Your quota resets at midnight UTC — keep exploring your Roadmap or Courses!',
  fetchPersistedUsageCount: (userId, since) =>
    prisma.chatMessage.count({
      where: {
        userId,
        role: 'user',
        createdAt: { gte: since }
      }
    })
});

export const aiQuizRateLimiter = createRateLimiter({
  namespace: 'ai-quiz-min',
  windowMs: 60 * 1000,
  maxRequests: 5,
  message: 'Too many AI quiz generation requests. Please wait a minute before generating another quiz.',
  persistent: true
});

export const aiQuizDailyCap = createDailyAiCapLimiter({
  namespace: 'ai-quiz-day',
  dailyMax: 15,
  message:
    'You have reached your daily AI quiz generation limit (15 quizzes/day). You can still practice existing quizzes or download PDFs anytime!',
  fetchPersistedUsageCount: (userId, since) =>
    prisma.quiz.count({
      where: {
        creatorId: userId,
        sourceType: { not: 'curated' },
        createdAt: { gte: since }
      }
    })
});
