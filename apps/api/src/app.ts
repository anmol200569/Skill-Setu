import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config';
import v1Router from './routes/v1';
import { generalRateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/error';

const PRODUCTION_ALLOWED_ORIGINS = ['https://turbo-amber-ue8igyf.vercel.app'];
const PROJECT_PREVIEW_HOST_REGEX =
  /^(skill-setu|turbo-amber-ue8igyf|temporary-turbo-amber-ue8igyf)(-[a-z0-9-]+)*\.vercel\.app$/;

function buildVercelPreviewOrigins(vercelEnvVars: {
  vercelUrl?: string;
  vercelBranchUrl?: string;
}): string[] {
  const out: string[] = [];
  for (const host of [vercelEnvVars.vercelUrl, vercelEnvVars.vercelBranchUrl]) {
    const trimmed = (host || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (trimmed && trimmed.endsWith('.vercel.app') && !trimmed.includes('/')) {
      out.push(`https://${trimmed}`);
    }
  }
  return out;
}

export function isProjectVercelPreviewOrigin(
  origin: string,
  vercelEnvVars: { vercelUrl?: string; vercelBranchUrl?: string } = {}
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' || parsed.port) {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const normalized = `https://${hostname}`;
  const dynamicPreviewOrigins = buildVercelPreviewOrigins(vercelEnvVars).map((o) =>
    o.toLowerCase()
  );
  if (dynamicPreviewOrigins.includes(normalized)) {
    return true;
  }

  return PROJECT_PREVIEW_HOST_REGEX.test(hostname);
}

export function isOriginAllowed(
  origin: string | undefined,
  env: string,
  configuredCorsOrigin: string,
  vercelEnv: string | undefined = process.env.VERCEL_ENV,
  vercelEnvVars: { vercelUrl?: string; vercelBranchUrl?: string } = {
    vercelUrl: process.env.VERCEL_URL,
    vercelBranchUrl: process.env.VERCEL_BRANCH_URL
  }
): boolean {
  if (!origin) return true;

  const normalizedOrigin = origin.replace(/\/+$/, '');
  const configuredList = configuredCorsOrigin
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configuredList.includes(normalizedOrigin)) {
    return true;
  }

  if (env === 'production') {
    if (PRODUCTION_ALLOWED_ORIGINS.includes(normalizedOrigin)) {
      return true;
    }

    // In Vercel Preview deployments (NODE_ENV=production & VERCEL_ENV=preview),
    // allow *.vercel.app preview URLs for this project only while keeping production strict.
    if (vercelEnv === 'preview') {
      return isProjectVercelPreviewOrigin(normalizedOrigin, vercelEnvVars);
    }

    return false;
  }

  // Allow localhost origins in development and test environments only
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalizedOrigin);
}

export function createApp(): Application {
  const app = express();

  // Security Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  // Strict CORS Configuration (restricted in production)
  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin, config.env, config.corsOrigin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    })
  );

  // Request Logging
  if (config.env !== 'test') {
    app.use(morgan('dev'));
  }

  // Request Body Parsers
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // General Rate Limiting
  app.use(generalRateLimiter);

  // Normalize paths for Vercel Serverless Function rewrites
  app.use((req, _res, next) => {
    const matchedPath = req.headers['x-matched-path'] as string;
    if (matchedPath && (req.url === '/' || req.url === '/api')) {
      req.url = matchedPath;
    }
    next();
  });

  // Health Check
  app.get(['/health', '/api/health', '/api/v1/health'], (_req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      platform: 'Skill Setu API',
      timestamp: new Date().toISOString(),
      environment: config.env
    });
  });

  // API Documentation Overview
  app.get('/api/docs', (_req: Request, res: Response) => {
    res.json({
      title: 'Skill Setu API Documentation',
      version: '1.0.0',
      description: 'AI Skill Intelligence & Learning Platform REST API',
      endpoints: {
        health: 'GET /health',
        auth: {
          me: 'GET /api/v1/auth/me',
          bootstrapAdmin: 'POST /api/v1/auth/bootstrap-admin'
        },
        profile: {
          get: 'GET /api/v1/profile',
          onboarding: 'POST /api/v1/profile/onboarding',
          update: 'PUT /api/v1/profile'
        },
        competency: {
          domains: 'GET /api/v1/competency/domains',
          skills: 'GET /api/v1/competency/skills',
          roles: 'GET /api/v1/competency/roles'
        },
        assessments: {
          questions: 'GET /api/v1/assessment/questions/:skillId',
          submit: 'POST /api/v1/assessment/submit',
          history: 'GET /api/v1/assessment/history'
        },
        gapAnalysis: {
          analysis: 'GET /api/v1/gap-analysis?roleId=:roleId'
        },
        courses: {
          list: 'GET /api/v1/courses',
          recommendations: 'GET /api/v1/courses/recommendations',
          details: 'GET /api/v1/courses/:id'
        },
        learningPaths: {
          get: 'GET /api/v1/learning-paths',
          regenerate: 'POST /api/v1/learning-paths/regenerate',
          progress: 'POST /api/v1/learning-paths/progress'
        },
        quizzes: {
          upload: 'POST /api/v1/quizzes/upload',
          generate: 'POST /api/v1/quizzes/generate',
          list: 'GET /api/v1/quizzes',
          get: 'GET /api/v1/quizzes/:id',
          submit: 'POST /api/v1/quizzes/submit',
          exportPdf: 'GET /api/v1/quizzes/:id/export-pdf'
        },
        assistant: {
          chat: 'POST /api/v1/assistant/chat',
          history: 'GET /api/v1/assistant/history'
        },
        analytics: {
          learner: 'GET /api/v1/analytics/learner',
          admin: 'GET /api/v1/analytics/admin'
        }
      }
    });
  });

  // Mount Versioned API Routes
  app.use(config.apiPrefix, v1Router);
  if (config.apiPrefix !== '/v1') {
    app.use('/v1', v1Router);
  }

  // 404 Route Catch-All
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: 'NotFound',
      message: 'The requested API route was not found on this server'
    });
  });

  // Central Error Handler
  app.use(errorHandler);

  return app;
}
