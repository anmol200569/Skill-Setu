# Skill Setu — Codebase & Runtime Audit (Updated Post-Fix)

**Repository:** `anmol200569/Skill-Setu`  
**Branch:** `fix/make-it-work`  
**Initial Audit Date:** 2026-12-06  
**Post-Fix Verification:** Completed for all static checks (`lint`, `typecheck`, `test`: 53 API + 15 Web, `build`), Playwright route/button audit (`npm run verify:links` across `guest`, `learner`, `admin`, `trainer` with `0` errors), and Task 1-4 parity, polish, and safety hardening.

## Task 1–4 Verification Summary (`fix/make-it-work`)

| Check / Area | Verified Result | Notes |
| --- | --- | --- |
| Task 1 Parity Features | Passed | Added `/skill-gaps` (`SkillGapsPage`), `CompareRoleModal` (`targetRoleId`), `NavbarSearch` + `/search`, `/roadmap` alias, and `?roleId=` filter on `GET /api/v1/courses/recommendations`. |
| Task 2 Playwright Link/Button Audit | `0` errors (`npm run verify:links`) | Crawled `guest` (12 routes, 45 links, 3 actions), `learner` (21 routes, 188 links, 33 actions), `admin` (25 routes, 262 links, 36 actions), `trainer` (24 routes, 245 links, 32 actions); fixed missing `key` in `CompetencyManagerPage.tsx`. |
| Task 3 Everyday-User Polish | Passed | Added global `ErrorBoundary`, lazy-loaded `CompetencyRadarChart`, dynamic page meta (`usePageMeta`), single-CTA Dashboard banner, complete EN/HI translations (>50 keys + parity test), skip links/landmarks, dark-mode contrast fixes, and empty-state CTAs. |
| Task 4 Cost & Safety Hardening | Passed | Per-user AI rate limits + daily caps (`10/min` & `40/day` Mentor, `5/min` & `15/day` Quiz) with isolated limiter namespaces, client + server `.pdf`/`.docx`/`.pptx` validation (`0`-byte + MIME/ext/magic/size), strict production CORS allowlist, and zero server secrets in `apps/web/dist/assets/*.js`. |
| Quality Suite (`lint`, `typecheck`, `test`, `build`) | Passed | `npm run test` passed 53 API + 15 Web (68 total); production Vite build clean. Live production DB not touched. |

> **Live DB / Auth Verification Note:**  
> Local `.env` does not contain `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_*`, or `GEMINI_API_KEY`. Authenticated learner/admin flows and DB persistence were verified with Vitest mocks and schema/controller inspection, and remain **Pending Live DEV Env** until DEV Supabase + Gemini credentials are supplied in `.env`.

---

## 1. Routes & Pages Status

| Route | Component | Initial Audit | Post-Fix Status | Details |
|---|---|---|---|---|
| `/` | `LandingPage` | Partial / Faked Preview | **Fixed** | Removed fake `98.4%` / `50+` stats; labeled sample preview explicitly as illustrative; made Career cards real links to `/courses?search=...`; fixed mobile header & RadarChart clipping; applied Newsreader + Manrope theme. |
| `/login` | `LoginPage` | Broken UI (eye icon below input) | **Fixed** | Fixed password eye toggle alignment via `Input.rightSlot`; lazy-initialized query error state; removed nested `<button>` inside `<a>`. |
| `/signup` | `SignupPage` | Broken UI / No profile sync | **Fixed** | Fixed password eye toggle alignment; `signUpWithEmail` refreshes backend profile before navigating; switched to `useWatch`. |
| `/forgot-password` | `ForgotPasswordPage` | Missing config banner | **Fixed** | Added Supabase configuration notice and normalized error formatting. |
| `/reset-password` | `ResetPasswordPage` | Missing header, aria-label | **Fixed** | Added brand header, back link, Supabase notice, `aria-label`, and `Input.rightSlot`. |
| `/auth/callback` | `AuthCallbackPage` | Repeating `useEffect` loop | **Fixed** | Memoized `refreshProfile` in `AuthContext`, added `hasProcessedRef` guard, and routed based on `profile.isOnboarded`. |
| `/onboarding` | `OnboardingPage` | Repeatable wizard / silent failures | **Fixed** | Added `shouldRedirectFromOnboarding` guard (`<Navigate to="/dashboard" />` when already onboarded), loading/error/retry states, and target-role skill prioritization. |
| `/dashboard` | `DashboardPage` | Fake `65%`/`'50+'`, dead links | **Fixed** | Removed fake fallbacks; added error/retry state; wired `totalCoursesAvailable`; rendered `recentAssessments` and `quizScoreHistory`. |
| `/assessments` | `AssessmentsPage` | Infinite spinner on 20/27 skills | **Fixed** | Seeded 5 diagnostic questions for all 27 skills (135 total); honored `?skillId=`; separated loading/empty/error states; surfaced submit errors. |
| `/courses` | `CoursesPage` | Blocked guests; enrollment broken | **Fixed** | Opened under `PublicOrLearnerLayout`; `"Add to My Learning Path"` inserts `LearningPathItem` and updates UI immediately without `alert()`. |
| `/courses/:id` | `CourseDetailPage` | Missing route (404 -> `/`) | **Fixed** | Built real `CourseDetailPage` with metadata, skills covered, Learning Path enrollment, and provider link. |
| `/learning-path` | `LearningPathPage` | Missing manual enrollments / no error UI | **Fixed** | Now includes manually added courses, preserves `Enrollment` progress on recalibration, and shows loading/empty/error states. |
| `/quizzes` | `QuizzesPage` | Empty by default / silent errors | **Fixed** | Created `seed-quizzes.ts` (27 practice quizzes); separated error state from empty state; added Topic Prompt mode and working attempt timer. |
| `/quizzes/generator` | `QuizzesPage` (`openGenerator`) | Missing route (404 -> `/`) | **Fixed** | Added `/quizzes/generator` route opening the AI Quiz Generator modal. |
| `/profile` | `ProfilePage` | Stale state / missing fields / `alert()` | **Fixed** | Syncs via `/profile`, adds `currentStatus` and `careerGoals`, updates `i18n` language on save, and shows inline feedback. |
| `/admin` | `AdminDashboardPage` | Hardcoded `68%` readiness | **Fixed** | Computes real readiness across learners (`"No data yet"` if none); hides Competency CTA from trainers; adds error/retry state. |
| `/admin/competency` | `CompetencyManagerPage` | Accessible to trainers / hardcoded role skills | **Fixed** | Restricted to `admin` only in `App.tsx` and `Sidebar`; added skill checkboxes, delete confirmation, and error/loading states. |
| `/admin/courses` | `CourseManagerPage` | Blocked trainers / `alert()` | **Fixed** | Allowed trainers (`requireTrainerOrAdmin`); added Zod validation, `CourseSkill` syncing, and inline delete confirmation. |
| `/admin/quizzes` | `QuizManagerPage` | No loading/empty/error UI / `alert()` | **Fixed** | Added loading skeleton, empty/error states, and inline delete confirmation. |
| `/admin/learners` | `AdminLearnersPage` | Stub (aliased `AdminDashboardPage`) | **Fixed** | Built real `AdminLearnersPage` backed by `GET /api/v1/analytics/admin/learners`. |
| `*` (404) | `NotFoundPage` | Silent redirect to `/` | **Fixed** | Built dedicated `404` page with navigation back to Home/Dashboard and Courses. |

---

## 2. Backend & API Endpoints Status

| Finding | Initial Audit | Post-Fix Status | Details |
|---|---|---|---|
| Unhandled async errors crashing Express 4 | Failing (`fetch failed` on DB error) | **Fixed** | Added `apps/api/src/utils/asyncHandler.ts` across all v1 routes and upgraded `errorHandler` (`ZodError`, Prisma `P2002`/`P2025`/`P2003`/`InitializationError`, `MulterError`, `SyntaxError`). Verified live: returns HTTP `503 DatabaseUnavailable` JSON without crashing. |
| Trainer RBAC mismatch | `403` on courses; UI exposed competency to trainers | **Fixed** | Backend `course.ts` uses `requireTrainerOrAdmin`; `competency.ts` uses `requireAdmin`; frontend `App.tsx`, `Sidebar.tsx`, and `AdminDashboardPage.tsx` match strictly. |
| Course-to-skill matching broken for 25/27 skills | UUID vs skill code mismatch | **Fixed** | Normalized matching on canonical `Skill.code` (`SkillGapItem.skillCode` + `courseSkills` join) and verified all 27 skills match in `recommendation.test.ts`. |
| `POST /learning-paths/progress` ignored non-path courses | Did not insert `LearningPathItem` | **Fixed** | Upserts `Enrollment` AND creates/updates `LearningPathItem` + recalculates `totalEstimatedHours` (tested in `learningPath.test.ts`). |
| `GET /assessment/questions/:skillId` leaked `explanation` | Returned `explanation` before submit | **Fixed** | Omitted `explanation` from pre-submission query; rejected empty/invalid submissions in `submitAssessment`. |
| `GET /quizzes/:id` accessible when unpublished | Learners could fetch draft quizzes | **Fixed** | Restricted unpublished quiz reads to trainer/admin or creator. |
| `GET /analytics/admin` hardcoded `68%` and `0.4 * total` | Faked metrics | **Fixed** | Replaced with real `computeSkillGapMetrics` aggregation across learners and real `domainLearnerSets` counts. |
| `assistantController` long answers & fake fallback | Long unformatted markdown; saved fake error reply | **Fixed** | Added ~150-word concise bullet prompt, lowered `maxOutputTokens` to `512` (mentor) / `4096` (quiz), throws `503` on failure, and renders markdown safely via `MarkdownRenderer`. |
| `fileExtractionService` `.ppt` / `.pptx` bugs | `.ppt` allowed then crashed; `.pptx` returned fake string | **Fixed** | Rejects `.ppt` up front in both `validateFileMetadata` and `QuizzesPage` UI; throws explicit error when `.pptx` parsing fails or yields no text. |
| `GET /api/v1/gap-analysis` & `POST /api/v1/auth/bootstrap-admin` | Unused by frontend (direct API endpoints) | **Still Open (Intentional)** | Retained as documented API endpoints (`gapAnalysis` powers `/analytics/learner` and `bootstrap-admin` is for CLI/ops bootstrap). |

---

## 3. Code Quality, Tooling & Verification Status

| Check | Initial Audit | Post-Fix Status | Details |
|---|---|---|---|
| `npm run lint` | No-op (0 lint scripts) | **Fixed** | Configured ESLint (`eslint.config.mjs`) + `"lint"` script in `@skill-setu/shared`, `@skill-setu/api`, and `@skill-setu/web`; fixed all 35 reported errors/warnings (`0` errors, `0` warnings). |
| `npm run typecheck` | Passing | **Fixed / Passing** | `0` TypeScript errors across all workspaces. |
| `npm run test` | 32 API + 7 Web tests | **Fixed / Passing** | Expanded to **44 API tests** + **10 Web tests** (covering `asyncHandler`, RBAC, `LearningPathItem` insertion, 27-skill recommendation matching, 27-skill diagnostic/quiz seeds, and onboarding redirect guards). |
| `npm run build` | 1,540 kB single JS bundle warning | **Fixed / Passing** | Code-split routes (`React.lazy`) + `manualChunks`; `0` chunk-size warnings (largest chunk 367 kB / 102 kB gzip). |
| Mobile UI & Accessibility (`375px` / `768px` / `1280px`) | Header overflow, clipped RadarChart, missing mobile menu | **Fixed** | Added mobile hamburger drawer in `Navbar`, fixed brand sizing at `375px`, fixed RadarChart `outerRadius="65%"`, added modal `role="dialog"` + `Escape` handling. |
| Live E2E with real Supabase & Gemini | Blocked by missing `.env` keys | **Still Open (Env Pending)** | Awaiting DEV Supabase + Gemini credentials in `.env` to run live signup/login/onboarding/AI quiz/mentor flows against PostgreSQL. |
