#!/usr/bin/env node
/**
 * Phase 4 Verification Script for Skill Setu
 * Checks every frontend route and API endpoint against running local servers.
 * Usage:
 *   WEB_URL=http://localhost:5173 API_URL=http://localhost:5000 node scripts/verify-routes.mjs
 */

const WEB_URL = process.env.WEB_URL || 'http://localhost:5173';
const API_URL = process.env.API_URL || 'http://localhost:5000';

const FRONTEND_ROUTES = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
  '/courses',
  '/courses/sample-course',
  '/search',
  '/onboarding',
  '/dashboard',
  '/skill-gaps',
  '/assessments',
  '/roadmap',
  '/learning-path',
  '/quizzes',
  '/quizzes/generator',
  '/profile',
  '/admin',
  '/admin/competency',
  '/admin/courses',
  '/admin/quizzes',
  '/admin/learners'
];

const API_CHECKS = [
  { path: '/health', expectedStatuses: [200] },
  { path: '/api/docs', expectedStatuses: [200] },
  { path: '/api/v1/competency/roles', expectedStatuses: [200, 503] },
  { path: '/api/v1/competency/skills', expectedStatuses: [200, 503] },
  { path: '/api/v1/courses', expectedStatuses: [200, 503] },
  { path: '/api/v1/profile', expectedStatuses: [401] },
  { path: '/api/v1/analytics/admin/learners', expectedStatuses: [401] }
];

async function main() {
  let failures = 0;

  console.log(`\nChecking Frontend SPA routes at ${WEB_URL}...`);
  for (const route of FRONTEND_ROUTES) {
    try {
      const res = await fetch(`${WEB_URL}${route}`);
      const html = await res.text();
      const ok = res.status === 200 && html.includes('<div id="root">');
      if (!ok) {
        failures++;
        console.error(`  [FAIL] ${route} -> HTTP ${res.status}`);
      } else {
        console.log(`  [PASS] ${route} -> HTTP ${res.status}`);
      }
    } catch (err) {
      failures++;
      console.error(`  [FAIL] ${route} -> ${err.message}`);
    }
  }

  console.log(`\nChecking API endpoints at ${API_URL}...`);
  for (const check of API_CHECKS) {
    try {
      const res = await fetch(`${API_URL}${check.path}`);
      const body = await res.json();
      const ok = check.expectedStatuses.includes(res.status);
      if (!ok) {
        failures++;
        console.error(`  [FAIL] ${check.path} -> HTTP ${res.status} (expected ${check.expectedStatuses.join('/')})`, body);
      } else {
        console.log(`  [PASS] ${check.path} -> HTTP ${res.status} (${body.error || body.status || 'ok'})`);
      }
    } catch (err) {
      failures++;
      console.error(`  [FAIL] ${check.path} -> ${err.message}`);
    }
  }

  if (failures > 0) {
    console.error(`\nVerification finished with ${failures} failure(s).`);
    process.exit(1);
  }
  console.log('\nAll frontend routes and API checks passed cleanly.');
}

main();
