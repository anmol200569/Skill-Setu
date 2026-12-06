import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import { ZodError, z } from 'zod';
import { createApp } from '../src/app';
import { asyncHandler } from '../src/utils/asyncHandler';
import { errorHandler } from '../src/middleware/error';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('API Authentication, Authorization, RBAC & Error Handling', () => {
  it('returns 200 OK on /health check', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
  });

  it('rejects unauthenticated requests to protected profile route with 401 Unauthorized', async () => {
    const res = await request(app).get('/api/v1/profile');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });

  it('rejects learner role attempting competency mutation with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/competency/roles')
      .set('Authorization', 'Bearer test-learner-token')
      .send({
        code: 'unauthorized-role',
        title: 'Unauthorized Role Creation',
        description: 'Testing RBAC',
        industryDemand: 'High',
        skills: []
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Forbidden');
  });

  it('rejects trainer role attempting competency/role mutation with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/competency/roles')
      .set('Authorization', 'Bearer test-trainer-token')
      .send({
        code: 'trainer-blocked-role',
        title: 'Trainer Blocked Role',
        description: 'Trainers cannot manage roles',
        industryDemand: 'High',
        skills: []
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Forbidden');
  });

  it('allows trainer role to pass RBAC on course management routes and validates payload', async () => {
    const res = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', 'Bearer test-trainer-token')
      .send({
        title: 'ab' // fails validation -> proves RBAC allowed trainer through
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('ValidationError');
    expect(res.body.message).toBeTruthy();
  });

  it('rejects learner role attempting course creation with 403 Forbidden', async () => {
    const res = await request(app)
      .post('/api/v1/courses')
      .set('Authorization', 'Bearer test-learner-token')
      .send({ title: 'Course', provider: 'CS50', destinationUrl: 'https://cs50.harvard.edu' });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Forbidden');
  });

  it('rejects learner role attempting quiz publish toggle with 403 Forbidden', async () => {
    const res = await request(app)
      .put('/api/v1/quizzes/quiz-123')
      .set('Authorization', 'Bearer test-learner-token')
      .send({ isPublished: false });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Forbidden');
  });

  it('allows administrator to pass RBAC check and validates payload schema', async () => {
    const res = await request(app)
      .post('/api/v1/competency/roles')
      .set('Authorization', 'Bearer test-admin-token')
      .send({
        code: 'bad'
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('ValidationError');
  });

  it('forwards async errors via asyncHandler to errorHandler and returns clean JSON', async () => {
    const testApp = express();
    testApp.get(
      '/boom-db',
      asyncHandler(async () => {
        const err = new Error('Connection failed');
        err.name = 'PrismaClientInitializationError';
        throw err;
      })
    );
    testApp.get(
      '/boom-zod',
      asyncHandler(async () => {
        z.object({ email: z.string().email() }).parse({ email: 'bad' });
      })
    );
    testApp.use(errorHandler);

    const dbRes = await request(testApp).get('/boom-db');
    expect(dbRes.status).toBe(503);
    expect(dbRes.body.error).toBe('DatabaseUnavailable');
    expect(dbRes.body.message).toBeTruthy();

    const zodRes = await request(testApp).get('/boom-zod');
    expect(zodRes.status).toBe(400);
    expect(zodRes.body.error).toBe('ValidationError');
    expect(zodRes.body.message).toContain('email');
  });

  it('catches DB failures on wrapped routes (e.g., GET /api/v1/competency/roles) without crashing', async () => {
    const spy = vi.spyOn(prisma.role, 'findMany').mockRejectedValueOnce(
      Object.assign(new Error('DB unreachable'), { name: 'PrismaClientInitializationError' })
    );

    const res = await request(app).get('/api/v1/competency/roles');
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('DatabaseUnavailable');
    expect(res.body.message).toBeTruthy();

    spy.mockRestore();
  });
});
