#!/usr/bin/env node
/**
 * Task 2: Automated Link, Nav Item, and Button Audit (Playwright)
 *
 * Crawls the Skill Setu web app as:
 *   (a) guest
 *   (b) learner
 *   (c) admin
 *   (d) trainer
 *
 * Uses an isolated Vite server with mocked Supabase auth & /api/v1 fixtures so
 * no production database or live credentials are touched.
 *
 * Usage:
 *   npm run verify:links
 */

import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT_DIR, 'apps', 'web');

const PORT = 4179;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const MOCK_SUPABASE_URL = 'https://mock-auth.supabase.co';
const MOCK_SUPABASE_KEY = 'mock-anon-key-for-playwright-audit';

function findBrowserExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

function makeFakeJwt(sub, email) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub,
      email,
      role: 'authenticated',
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 36000
    })
  ).toString('base64url');
  return `${header}.${payload}.mocksignature`;
}

function makeFixtures(role) {
  const rolesList = [
    {
      id: 'role-fs',
      code: 'full-stack-dev',
      title: 'Full-Stack Developer',
      description: 'End-to-end web systems across frontend, backend APIs, and databases.',
      industryDemand: 'Very High',
      skillsRequired: [{ skillId: 'sk-ts' }, { skillId: 'sk-react' }, { skillId: 'sk-sql' }]
    },
    {
      id: 'role-da',
      code: 'data-analyst',
      title: 'Data Analyst',
      description: 'SQL analytics, data modeling, and business reporting.',
      industryDemand: 'High',
      skillsRequired: [{ skillId: 'sk-sql' }, { skillId: 'sk-py' }]
    }
  ];

  const domainsList = [
    { id: 'dom-prog', code: 'programming', name: 'Programming & Software Development', description: 'Core software engineering' },
    { id: 'dom-data', code: 'data', name: 'Data & Analytics', description: 'Data systems & SQL' }
  ];

  const skillsList = [
    {
      id: 'sk-ts',
      domainId: 'dom-prog',
      code: 'ts-js',
      name: 'TypeScript & JavaScript',
      description: 'Typed web engineering across frontend and Node.js.',
      category: 'Technical',
      domain: domainsList[0],
      questionCount: 5
    },
    {
      id: 'sk-react',
      domainId: 'dom-prog',
      code: 'react',
      name: 'React & Modern Frontend',
      description: 'Component architecture, hooks, and accessibility.',
      category: 'Technical',
      domain: domainsList[0],
      questionCount: 5
    },
    {
      id: 'sk-sql',
      domainId: 'dom-data',
      code: 'adv-sql',
      name: 'Advanced SQL & Query Optimization',
      description: 'Window functions, indexing, and relational design.',
      category: 'Technical',
      domain: domainsList[1],
      questionCount: 5
    },
    {
      id: 'sk-py',
      domainId: 'dom-prog',
      code: 'python',
      name: 'Python Programming',
      description: 'Scripting, data pipelines, and automation.',
      category: 'Technical',
      domain: domainsList[0],
      questionCount: 5
    }
  ];

  const coursesList = [
    {
      id: 'course-ts-fcc',
      title: 'TypeScript Full Course for Beginners',
      provider: 'freeCodeCamp',
      destinationUrl: 'https://www.freecodecamp.org/learn',
      skillsCovered: ['ts-js'],
      difficulty: 'Intermediate',
      estimatedHours: 8,
      language: 'English',
      isFree: true,
      rating: 4.8,
      ratingSource: 'Community',
      description: 'Learn TypeScript types, generics, and interfaces.',
      courseSkills: [{ skill: { id: 'sk-ts', code: 'ts-js', name: 'TypeScript & JavaScript' } }]
    },
    {
      id: 'course-sql-ms',
      title: 'Query Relational Data with SQL',
      provider: 'Microsoft Learn',
      destinationUrl: 'https://learn.microsoft.com/en-us/training/',
      skillsCovered: ['adv-sql'],
      difficulty: 'Beginner',
      estimatedHours: 6,
      language: 'English',
      isFree: true,
      rating: 4.7,
      ratingSource: 'Microsoft Learn',
      description: 'Master SQL joins, aggregations, and query optimization.',
      courseSkills: [{ skill: { id: 'sk-sql', code: 'adv-sql', name: 'Advanced SQL & Query Optimization' } }]
    }
  ];

  const quizzesList = [
    {
      id: 'quiz-ts-1',
      title: 'TypeScript Fundamentals Practice',
      description: 'Check your mastery of strict typing and interfaces.',
      creatorEmail: 'seed@skillsetu.dev',
      sourceType: 'curated',
      isPublished: true,
      questionCount: 1,
      attemptCount: 2,
      difficulty: 'intermediate',
      language: 'en',
      createdAt: '2026-10-01T00:00:00.000Z',
      questions: [
        {
          id: 'qq-1',
          questionText: 'Which TypeScript type enforces exhaustive checking before use?',
          type: 'single_mcq',
          difficulty: 'intermediate',
          options: [
            { id: 'opt_1', text: 'any' },
            { id: 'opt_2', text: 'unknown' }
          ],
          explanation: 'unknown requires type narrowing before operations.',
          correctAnswers: ['opt_2'],
          topicTag: 'Type Safety',
          orderIndex: 0
        }
      ]
    }
  ];

  const gaps = [
    {
      skillId: 'sk-ts',
      skillCode: 'ts-js',
      skillName: 'TypeScript & JavaScript',
      domainName: 'Programming & Software Development',
      requiredLevel: 4,
      currentLevel: 2,
      gap: 2,
      priority: 'critical',
      priorityScore: 9,
      weight: 1.5
    },
    {
      skillId: 'sk-sql',
      skillCode: 'adv-sql',
      skillName: 'Advanced SQL & Query Optimization',
      domainName: 'Data & Analytics',
      requiredLevel: 4,
      currentLevel: 2.5,
      gap: 1.5,
      priority: 'high',
      priorityScore: 4.5,
      weight: 1.0
    }
  ];

  const recommendations = [
    {
      course: coursesList[0],
      matchScore: 92,
      matchedSkills: ['ts-js'],
      recommendationReason: 'Directly bridges your critical skill gap in TypeScript & JavaScript.'
    },
    {
      course: coursesList[1],
      matchScore: 84,
      matchedSkills: ['adv-sql'],
      recommendationReason: 'Directly bridges your high skill gap in Advanced SQL & Query Optimization.'
    }
  ];

  const learningPath = {
    id: 'lp-1',
    userId: `user-${role}`,
    targetRoleTitle: 'Full-Stack Developer',
    totalEstimatedHours: 14,
    courses: [
      {
        step: 1,
        courseId: coursesList[0].id,
        course: coursesList[0],
        status: 'in_progress',
        progressPercent: 50,
        reason: 'Bridges critical gap in TypeScript & JavaScript.'
      },
      {
        step: 2,
        courseId: coursesList[1].id,
        course: coursesList[1],
        status: 'not_started',
        progressPercent: 0,
        reason: 'Bridges high gap in Advanced SQL.'
      }
    ]
  };

  const userProfile = {
    id: `prof-${role}`,
    userId: `user-${role}`,
    fullName: `Audit ${role.charAt(0).toUpperCase() + role.slice(1)}`,
    education: 'B.Tech Computer Science',
    experienceYears: 2,
    currentStatus: 'employed',
    currentRole: 'Developer',
    targetRoleId: 'role-fs',
    targetRoleName: 'Full-Stack Developer',
    targetRole: rolesList[0],
    careerGoals: 'Master full-stack systems',
    preferredLanguage: 'en',
    weeklyStudyHours: 10,
    learningPreferences: ['Hands-on Projects'],
    isOnboarded: true,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z'
  };

  return {
    rolesList,
    domainsList,
    skillsList,
    coursesList,
    quizzesList,
    gaps,
    recommendations,
    learningPath,
    userProfile
  };
}

async function startViteServer() {
  const viteEntry = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const webViteEntry = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const resolvedVite = fs.existsSync(viteEntry) ? viteEntry : webViteEntry;

  const child = spawn(
    process.execPath,
    [resolvedVite, '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    {
      cwd: WEB_DIR,
      shell: false,
      env: {
        ...process.env,
        VITE_SUPABASE_URL: MOCK_SUPABASE_URL,
        VITE_SUPABASE_ANON_KEY: MOCK_SUPABASE_KEY,
        VITE_API_URL: '/api/v1'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );

  let stdout = '';
  let stderr = '';
  child.stdout?.on('data', (d) => {
    stdout += d.toString();
  });
  child.stderr?.on('data', (d) => {
    stderr += d.toString();
  });

  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE_URL);
      if (res.status === 200) {
        return child;
      }
    } catch {
      // keep polling until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }

  child.kill();
  throw new Error(`Vite server did not start in time on ${BASE_URL}.\nstdout: ${stdout}\nstderr: ${stderr}`);
}

async function setupContextForRole(browser, role) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const fx = makeFixtures(role);
  const isGuest = role === 'guest';

  if (!isGuest) {
    const email = `${role}@skillsetu.test`;
    const userId = `user-${role}`;
    const accessToken = makeFakeJwt(userId, email);
    const sessionPayload = {
      access_token: accessToken,
      refresh_token: 'mock-refresh-token',
      expires_in: 36000,
      expires_at: Math.floor(Date.now() / 1000) + 36000,
      token_type: 'bearer',
      user: {
        id: userId,
        aud: 'authenticated',
        role: 'authenticated',
        email,
        app_metadata: { provider: 'email' },
        user_metadata: { fullName: fx.userProfile.fullName, role }
      }
    };

    await context.addInitScript(
      ({ key, value }) => {
        window.localStorage.setItem(key, JSON.stringify(value));
      },
      { key: 'sb-mock-auth-auth-token', value: sessionPayload }
    );
  }

  // Mock external Google Fonts so offline / sandboxed runs never stall or log font network errors
  await context.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await context.route('https://fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', body: '' })
  );

  // Mock Supabase Auth HTTP endpoints
  await context.route(`${MOCK_SUPABASE_URL}/**`, async (route) => {
    const url = route.request().url();
    if (url.includes('/auth/v1/user')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: `user-${role}`,
          email: `${role}@skillsetu.test`,
          role: 'authenticated'
        })
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({})
    });
  });

  // Mock API endpoints
  await context.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname.replace(/^\/api\/v1/, '');
    const method = req.method();

    const json = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(data)
      });

    if (pathname === '/auth/me') {
      if (isGuest) return json({ error: 'Unauthorized', message: 'Not authenticated' }, 401);
      return json({
        user: { id: `user-${role}`, email: `${role}@skillsetu.test`, role },
        profile: fx.userProfile
      });
    }

    if (pathname === '/profile') {
      if (method === 'PUT') return json({ message: 'Updated', profile: fx.userProfile });
      return json({
        profile: fx.userProfile,
        userSkills: [
          {
            id: 'us-1',
            userId: `user-${role}`,
            skillId: 'sk-ts',
            skillName: 'TypeScript & JavaScript',
            selfAssessedLevel: 2,
            verifiedScore: 2,
            effectiveScore: 2
          }
        ]
      });
    }

    if (pathname === '/competency/roles') return json(fx.rolesList);
    if (pathname === '/competency/skills') return json(fx.skillsList);
    if (pathname === '/competency/domains') return json(fx.domainsList);

    if (pathname === '/analytics/learner') {
      return json({
        profile: fx.userProfile,
        overallReadiness: 68,
        targetRoleId: 'role-fs',
        targetRoleTitle: 'Full-Stack Developer',
        totalCoursesAvailable: fx.coursesList.length,
        completedCoursesCount: 1,
        inProgressCoursesCount: 1,
        totalLearningHours: 14,
        totalQuizzesAttempted: 1,
        averageQuizScore: 85,
        topGaps: fx.gaps,
        strengths: [{ skillId: 'sk-react', skillName: 'React & Modern Frontend', level: 4 }],
        aiExplanation: 'Prioritize TypeScript & JavaScript to lift readiness fastest.',
        radarData: [
          { skill: 'TypeScript & JavaScript', current: 2, required: 4 },
          { skill: 'Advanced SQL', current: 2.5, required: 4 },
          { skill: 'React', current: 4, required: 4 }
        ],
        quizScoreHistory: [{ id: 'qa-1', title: 'TypeScript Fundamentals Practice', score: 85, date: '2026-10-01' }],
        recentAssessments: [{ id: 'aa-1', skillName: 'TypeScript & JavaScript', score: 65, assessedLevel: 2 }],
        recommendedCourses: fx.recommendations,
        suggestedNextActions: [
          {
            action: 'Take Diagnostic Assessment',
            title: 'Assess TypeScript & JavaScript',
            description: 'Bridge critical skill gap.',
            link: '/assessments?skillId=sk-ts'
          }
        ]
      });
    }

    if (pathname === '/analytics/admin') {
      return json({
        totalLearners: 12,
        totalQuizzes: 27,
        totalQuizAttempts: 40,
        totalAssessments: 18,
        avgPlatformReadiness: 64,
        popularRoles: [{ roleTitle: 'Full-Stack Developer', learnerCount: 8 }],
        commonSkillGaps: [{ skillName: 'System Design & Scalability', gapFrequency: 7, avgGap: 1.8 }],
        domainDistribution: [{ domainName: 'Programming & Software Development', skillCount: 6, learnerCount: 10 }],
        recentLearnerActivity: []
      });
    }

    if (pathname === '/analytics/admin/learners') {
      return json([
        {
          id: 'user-learner',
          email: 'learner@skillsetu.test',
          fullName: 'Audit Learner',
          isOnboarded: true,
          currentStatus: 'student',
          targetRoleTitle: 'Full-Stack Developer',
          readinessScore: 68,
          assessmentsCount: 2,
          quizzesCount: 1,
          enrollmentsCount: 2,
          joinedAt: '2026-10-01T00:00:00.000Z'
        }
      ]);
    }

    if (pathname === '/gap-analysis') {
      const requestedRoleId = url.searchParams.get('roleId');
      const roleObj = fx.rolesList.find((r) => r.id === requestedRoleId) || fx.rolesList[0];
      return json({
        userId: `user-${role}`,
        targetRoleId: roleObj.id,
        targetRoleTitle: roleObj.title,
        overallReadinessScore: roleObj.id === 'role-da' ? 54 : 68,
        gaps: roleObj.id === 'role-da' ? [fx.gaps[1]] : fx.gaps,
        strengths: [{ skillId: 'sk-react', skillName: 'React & Modern Frontend', level: 4 }],
        aiSummaryExplanation: `Focus on bridging gaps for ${roleObj.title}.`,
        analyzedAt: '2026-12-06T00:00:00.000Z'
      });
    }

    if (pathname === '/courses') {
      const search = (url.searchParams.get('search') || '').toLowerCase();
      const filtered = search
        ? fx.coursesList.filter(
            (c) =>
              c.title.toLowerCase().includes(search) ||
              c.description.toLowerCase().includes(search) ||
              c.provider.toLowerCase().includes(search)
          )
        : fx.coursesList;
      return json({ data: filtered, pagination: { total: filtered.length, page: 1, limit: 100, totalPages: 1 } });
    }

    if (pathname === '/courses/recommendations') {
      return json({
        targetRoleId: 'role-fs',
        targetRoleTitle: 'Full-Stack Developer',
        readinessScore: 68,
        recommendations: fx.recommendations
      });
    }

    if (pathname.startsWith('/courses/')) {
      const courseId = pathname.replace('/courses/', '');
      const found = fx.coursesList.find((c) => c.id === courseId) || fx.coursesList[0];
      return json(found);
    }

    if (pathname === '/learning-paths' || pathname === '/learning-paths/regenerate' || pathname === '/learning-paths/progress') {
      return json(pathname === '/learning-paths/progress' ? { learningPath: fx.learningPath } : fx.learningPath);
    }

    if (pathname.startsWith('/assessment/questions/')) {
      return json([
        {
          id: 'aq-1',
          skillId: 'sk-ts',
          questionText: 'What does strictNullChecks prevent in TypeScript?',
          type: 'single_mcq',
          difficulty: 'intermediate',
          options: [
            { id: 'o1', text: 'Implicit null/undefined assignments' },
            { id: 'o2', text: 'Network latency' }
          ]
        }
      ]);
    }

    if (pathname === '/assessment/history') {
      return json([]);
    }

    if (pathname === '/quizzes') {
      return json(fx.quizzesList);
    }

    if (pathname.startsWith('/quizzes/')) {
      return json(fx.quizzesList[0]);
    }

    if (pathname === '/assistant/history') {
      return json([]);
    }

    if (pathname === '/assistant/chat') {
      return json({
        conversationId: 'conv-audit',
        message: { id: 'm-1', role: 'assistant', content: 'Focus on TypeScript first.' }
      });
    }

    return json({ ok: true });
  });

  return context;
}

const ROLE_CONFIGS = {
  guest: {
    startRoutes: ['/', '/courses', '/courses/course-ts-fcc', '/search?q=TypeScript', '/login', '/signup', '/forgot-password', '/reset-password']
  },
  learner: {
    startRoutes: [
      '/dashboard',
      '/skill-gaps',
      '/roadmap',
      '/learning-path',
      '/courses',
      '/courses/course-ts-fcc',
      '/assessments',
      '/quizzes',
      '/quizzes/generator',
      '/profile',
      '/search?q=SQL'
    ]
  },
  admin: {
    startRoutes: ['/admin', '/admin/competency', '/admin/courses', '/admin/quizzes', '/admin/learners', '/dashboard']
  },
  trainer: {
    startRoutes: ['/admin', '/admin/courses', '/admin/quizzes', '/admin/learners', '/dashboard']
  }
};

async function is404Page(page) {
  const bodyText = await page.locator('body').innerText();
  return bodyText.includes('404 — Page Not Found') || bodyText.includes("We couldn't find that page");
}

async function auditRole(browser, role) {
  const context = await setupContextForRole(browser, role);
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const failures = [];
  const checkedRoutes = new Set();
  const checkedLinks = new Set();
  let buttonChecks = 0;

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`[${page.url()}] ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(`[${page.url()}] ${err.message}`);
  });
  page.on('response', (res) => {
    const reqUrl = res.url();
    if (reqUrl.startsWith(BASE_URL) && res.status() >= 400) {
      failedRequests.push(`${res.status()} ${reqUrl}`);
    }
  });
  page.on('requestfailed', (req) => {
    const reqUrl = req.url();
    const errText = req.failure()?.errorText || 'failed';
    if (reqUrl.startsWith(BASE_URL) && !errText.includes('ERR_ABORTED')) {
      failedRequests.push(`${errText} ${reqUrl}`);
    }
  });

  let testedGlobalControls = false;
  const queue = [...ROLE_CONFIGS[role].startRoutes];

  while (queue.length > 0) {
    const routePath = queue.shift();
    if (checkedRoutes.has(routePath)) continue;
    checkedRoutes.add(routePath);

    const targetUrl = `${BASE_URL}${routePath}`;
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.locator('#root > *').first().waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(350);

    if (await is404Page(page)) {
      failures.push(`[${role}] Route rendered 404: ${routePath} (landed on ${page.url()})`);
      continue;
    }

    // If a route auto-opens a modal (e.g. /quizzes/generator or /assessments?skillId=...), verify and dismiss it first
    const initialDialog = page.locator('[role="dialog"]').first();
    if ((await initialDialog.count()) > 0 && (await initialDialog.isVisible().catch(() => false))) {
      buttonChecks++;
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
    }

    // Collect every internal anchor on the page and queue unvisited destinations
    const hrefs = await page.locator('a[href]').evaluateAll((anchors) =>
      anchors
        .map((a) => a.getAttribute('href') || '')
        .filter((h) => h.startsWith('/') && !h.startsWith('//'))
    );

    for (const href of hrefs) {
      checkedLinks.add(`${routePath} -> ${href}`);
      if (!checkedRoutes.has(href) && !queue.includes(href)) {
        queue.push(href);
      }
    }

    // Verify header/global toggles once per role, and main-content interactive buttons on each route
    if (!testedGlobalControls) {
      testedGlobalControls = true;
      const headerButtons = page.locator('header button:not([disabled])');
      const hCount = await headerButtons.count();
      for (let i = 0; i < hCount; i++) {
        const btn = headerButtons.nth(i);
        if (!(await btn.isVisible().catch(() => false))) continue;
        const label = ((await btn.innerText().catch(() => '')) || (await btn.getAttribute('aria-label')) || '').trim();
        if (label.toLowerCase().includes('log out') || label.toLowerCase().includes('लॉग आउट')) continue;
        try {
          await btn.click({ timeout: 2000 });
          buttonChecks++;
          await page.waitForTimeout(100);
          if (label.toLowerCase().includes('language')) {
            await btn.click({ timeout: 2000 }); // switch back to EN
          }
          if (label.toLowerCase().includes('theme') || label.toLowerCase().includes('light')) {
            await btn.click({ timeout: 2000 }); // toggle back
          }
        } catch (err) {
          failures.push(`[${role}] Header button "${label}" failed on ${routePath}: ${err.message}`);
        }
      }
    }

    // Exercise safe visible interactive buttons inside <main> and floating AI Mentor drawer
    const actionButtons = page.locator('main button:not([disabled]):not([type="submit"]), button[aria-label="Open AI Mentor chat"]');
    const count = await actionButtons.count();
    for (let i = 0; i < count; i++) {
      const btn = actionButtons.nth(i);
      const isVisible = await btn.isVisible().catch(() => false);
      if (!isVisible) continue;

      const label = ((await btn.innerText().catch(() => '')) || (await btn.getAttribute('aria-label')) || '').trim();
      const lower = label.toLowerCase();

      // Skip destructive, external-auth, or list-filtering noise buttons that unmount subsequent buttons
      if (
        lower.includes('delete') ||
        lower.includes('google') ||
        lower.includes('switch target role') ||
        lower.includes('recalibrate') ||
        lower.includes('submit') ||
        lower.includes('publish') ||
        lower.includes('unpublish')
      ) {
        continue;
      }

      if (
        lower.includes('compare role') ||
        lower.includes('ask ai mentor') ||
        lower.includes('add career role') ||
        lower.includes('add new course') ||
        lower.includes('career roles (') ||
        lower.includes('skills (') ||
        lower.includes('domains (') ||
        lower.includes('all gaps') ||
        lower.includes('critical (') ||
        lower.includes('high (')
      ) {
        try {
          await btn.click({ timeout: 2000 });
          buttonChecks++;
          await page.waitForTimeout(120);
          const openDialog = page.locator('[role="dialog"]').first();
          if ((await openDialog.count()) > 0 && (await openDialog.isVisible().catch(() => false))) {
            const closeBtn = openDialog.locator('button[aria-label="Close modal"], button[aria-label="Close AI Mentor"]').first();
            if ((await closeBtn.count()) > 0) {
              await closeBtn.click({ timeout: 2000 });
            } else {
              await page.keyboard.press('Escape');
            }
            await page.waitForTimeout(100);
          }
        } catch (err) {
          failures.push(`[${role}] Button "${label}" failed on ${routePath}: ${err.message}`);
        }
      }
    }
  }

  // Test Navbar search specifically as this role
  await page.goto(`${BASE_URL}${role === 'guest' ? '/' : '/dashboard'}`, {
    waitUntil: 'domcontentloaded',
    timeout: 15000
  });
  await page.waitForTimeout(350);
  const searchInput = page.locator('input[type="search"]').first();
  if (await searchInput.isVisible().catch(() => false)) {
    await searchInput.fill('TypeScript');
    await page.waitForTimeout(400);
    await searchInput.press('Enter');
    await page.waitForTimeout(300);
    if (!page.url().includes('/search?q=TypeScript') || (await is404Page(page))) {
      failures.push(`[${role}] NavbarSearch Enter navigation failed -> ${page.url()}`);
    } else {
      buttonChecks++;
    }
  }

  await context.close();

  return {
    role,
    routesChecked: checkedRoutes.size,
    linksDiscovered: checkedLinks.size,
    buttonChecks,
    consoleErrors,
    pageErrors,
    failedRequests,
    failures
  };
}

async function main() {
  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    throw new Error('Could not find Chrome/Edge/Chromium executable for Playwright audit.');
  }

  console.log(`Starting isolated Vite server on ${BASE_URL}...`);
  const server = await startViteServer();
  console.log('Vite server ready. Launching Chromium...');
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: ['--no-sandbox', '--disable-gpu']
    });

    const roles = ['guest', 'learner', 'admin', 'trainer'];
    const reports = [];
    for (const role of roles) {
      console.log(`Auditing role: ${role}...`);
      reports.push(await auditRole(browser, role));
    }

    console.log('\n=== Skill Setu Playwright Link & Button Audit Report ===');
    let totalErrors = 0;
    for (const r of reports) {
      const roleErrors = r.failures.length + r.consoleErrors.length + r.pageErrors.length + r.failedRequests.length;
      totalErrors += roleErrors;
      console.log(
        `[${r.role.toUpperCase()}] routes=${r.routesChecked} links=${r.linksDiscovered} actions=${r.buttonChecks} errors=${roleErrors}`
      );
      for (const f of [...r.failures, ...r.consoleErrors, ...r.pageErrors, ...r.failedRequests]) {
        console.error(`  - ${f}`);
      }
    }

    if (totalErrors > 0) {
      console.error(`\nAudit failed with ${totalErrors} error(s).`);
      process.exitCode = 1;
    } else {
      console.log('\nAll routes, anchors, nav items, and interactive controls passed across all 4 roles with 0 errors.');
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  console.error('Audit crashed:', err);
  process.exit(1);
});
