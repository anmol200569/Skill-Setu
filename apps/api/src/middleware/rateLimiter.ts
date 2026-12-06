import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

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

export function createRateLimiter(options: {
  namespace?: string;
  windowMs: number;
  maxRequests: number;
  message?: string;
}) {
  const {
    namespace = 'default',
    windowMs,
    maxRequests,
    message = 'Too many requests. Please slow down.'
  } = options;
  const store = new Map<string, RateLimitRecord>();
  activeStores.push(store);

  return (req: Request, res: Response, next: NextFunction): void => {
    if (shouldSkipRateLimit()) {
      next();
      return;
    }

    const identity = req.user?.id || req.ip || 'anonymous';
    const key = `${namespace}:${identity}`;
    const now = Date.now();
    const record = store.get(key);

    if (!record || now > record.resetTime) {
      store.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', maxRequests - 1);
      next();
      return;
    }

    if (record.count >= maxRequests) {
      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      res.status(429).json({
        error: 'TooManyRequests',
        message,
        retryAfterSeconds
      });
      return;
    }

    record.count += 1;
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', maxRequests - record.count);
    next();
  };
}

export function createDailyAiCapLimiter(options: {
  namespace: string;
  dailyMax: number;
  message: string;
  fetchPersistedUsageCount?: (userId: string, since: Date) => Promise<number>;
}) {
  const { namespace, dailyMax, message, fetchPersistedUsageCount } = options;
  const dailyStore = new Map<string, RateLimitRecord>();
  activeStores.push(dailyStore);

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (shouldSkipRateLimit()) {
      next();
      return;
    }

    const userId = req.user?.id;
    const identity = userId || req.ip || 'anonymous';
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
          // Fallback to in-memory counter if database lookup is unavailable
        }
      }
      record = {
        count: initialCount,
        resetTime: now + getMsUntilUtcMidnight()
      };
      dailyStore.set(key, record);
    }

    if (record.count >= dailyMax) {
      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      res.setHeader('X-DailyLimit-Limit', dailyMax);
      res.setHeader('X-DailyLimit-Remaining', 0);
      res.status(429).json({
        error: 'DailyLimitExceeded',
        message,
        retryAfterSeconds
      });
      return;
    }

    record.count += 1;
    res.setHeader('X-DailyLimit-Limit', dailyMax);
    res.setHeader('X-DailyLimit-Remaining', Math.max(0, dailyMax - record.count));
    next();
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
  message: 'AI processing rate limit reached. Please wait a minute before sending another AI query.'
});

export const aiMentorRateLimiter = createRateLimiter({
  namespace: 'ai-mentor-min',
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'You are sending messages to AI Mentor too quickly. Please wait a minute and try again.'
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
  message: 'Too many AI quiz generation requests. Please wait a minute before generating another quiz.'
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
