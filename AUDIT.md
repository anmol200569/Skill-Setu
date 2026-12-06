# Skill Setu — Phase 1 Codebase & Runtime Audit

**Repository:** `anmol200569/Skill-Setu`  
**Audit Date:** 2026-12-06  
**Audit Scope:** Full static code review (`apps/web`, `apps/api`, `packages/shared`, `api/index.ts`, Prisma schema & seed) + local runtime verification (`vite` on `:5173`, `tsx` Express API on `:5000`, headless browser click-through & responsive check).

> **Environment Note on Live Auth/DB Runtime Testing:**  
> The local `.env` in the repo root contains only `NODE_ENV`, `PORT`, `API_PREFIX`, `CORS_ORIGIN`, and `GEMINI_MODEL`. It does **not** contain `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, or `GEMINI_API_KEY`.  
> As a result, logged-out routes, redirects, responsive layout, API server health, and unconfigured-DB failure behavior were verified live in the browser and against the running API, while authenticated learner/admin flows were audited line-by-line across every frontend page, API controller, Prisma model, and test suite.

---

## Executive Summary of Critical Bugs

1. **Express 4 Unhandled Async Rejections Crash the API Server:** Almost all async Express handlers (`competencyController.ts`, `courseController.ts`, `profileController.ts`, `assessmentController.ts`, `learningPathController.ts`, `analyticsController.ts`, `authController.ts`, `assistantController.ts`, and 5 handlers in `quizController.ts`) lack `try/catch` or an async wrapper forwarding errors to `errorHandler`. Any database or validation exception crashes the Node process (`fetch failed` on the client).
2. **Broken / Dead Routes Referenced by Dashboard & Nav:**
   - `analyticsController.ts` generates `suggestedNextActions` pointing to `/courses/:id` and `/quizzes/generator` — **neither route exists** in `apps/web/src/App.tsx`, so clicking them silently redirects to `/` (LandingPage).
   - `analyticsController.ts` also links to `/assessments?skillId=...`, which `AssessmentsPage.tsx` completely ignores.
   - `/admin/learners` in `Sidebar.tsx` and `App.tsx` is a stub aliasing `AdminDashboardPage` instead of a learner cohorts view.
   - Catch-all `*` route silently redirects to `/` instead of rendering a 404 Not Found page.
3. **Diagnostic Assessments Spin Forever on 20 of 27 Skills:** `apps/api/prisma/seedData.ts` seeds 27 skills across 7 domains, but only **8 diagnostic questions covering 7 skills** (`ts-js`, `react`, `adv-sql`, `llm-genai`, `rag-vector`, `sys-design`, `appsec-owasp`). Clicking "Start Diagnostic" on any of the remaining 20 skills returns `[]`, causing `AssessmentsPage.tsx` (`questions.length === 0`) to show an infinite loading spinner.
4. **Course-to-Skill Matching Broken for 25 of 27 Skills:** `curatedCoursesData` stores skill **codes** (e.g. `ts-js`, `sys-design`, `sql-db`, `appsec-owasp`) in `Course.skillsCovered`, while `recommendationEngine.ts` matches against `gap.skillId` (a UUID) and `gap.skillName` (e.g. `"System Design & Scalability"`). Nearly all hyphenated skill codes fail to match!
5. **Adding a Course Does NOT Update Learning Path:** `CoursesPage.tsx` `"Add to My Learning Path"` calls `POST /api/v1/learning-paths/progress`, which only runs `prisma.learningPathItem.updateMany(...)`. If the course wasn't already in the 5 auto-generated `LearningPathItem` rows, nothing is added to the Learning Path.
6. **Empty AI Quizzes Page:** `seed.ts` seeds **0 quizzes**, and `QuizzesPage.tsx` swallows API errors in `loadQuizzes()`, showing `"No quizzes generated yet"` for both empty DBs and failed API calls.
7. **Wizard / Auth Callback Repetition Issues:**
   - `AuthCallbackPage.tsx` includes un-memoized `refreshProfile` in its `useEffect` dependency array, re-triggering the auth callback effect on context re-renders.
   - `OnboardingPage.tsx` has no guard redirecting already-onboarded users (`profile?.isOnboarded === true`) to `/dashboard`.
   - `AuthContext.tsx` swallows `/auth/me` errors (`console.warn` only) and never clears stale `profile` when `data.profile` is null; `SignupPage.tsx` navigates to `/onboarding` without refreshing profile; `ProtectedRoute` traps users on `/onboarding` if `refreshProfile` fails silently.
   - `AssessmentsPage.tsx` fails silently (`console.error` only) if `POST /assessment/submit` errors, leaving the user stuck on the last question.
8. **AI Mentor Raw Markdown & Long Answers:** `AIChatDrawer.tsx` renders messages in a `whitespace-pre-wrap` `<div>` without a markdown parser (displaying raw `**`, `###`, `` ` ``, lists), and `assistantController.ts` / `aiService.ts` (`maxOutputTokens: 8192`) impose no strict length/conciseness cap.
9. **Missing Mobile Navigation & Layout Bugs:** Both `Navbar` center links and `Sidebar` use `hidden md:flex` with **no mobile menu/drawer**, leaving logged-in mobile users with zero page navigation. `LoginPage` and `SignupPage` render the show-password eye button **below** the input field; `LandingPage` overflows header on 375px and clips 4 of 6 RadarChart labels.
10. **Fake / Hardcoded Data & Silent Error Swallowing:** Hardcoded stats/readiness (`98.4%`, `68% / B+`, fallback `65%`, `avgPlatformReadiness = 68`, `learnerCount = totalLearners * 0.4`), fake PPTX fallback string, `alert()`/`confirm()` dialogs, and missing loading/error states across pages.

---

## 1. Frontend Routes & Pages Audit (`apps/web/src/App.tsx`)

| Route | Component | Auth / Guard | Status | Observations & Issues |
|---|---|---|---|---|
| `/` | `LandingPage` | Public | **Partial / Faked Preview** | Loads HTTP 200 with 0 console errors. Contains hardcoded stats (`50+`, `98.4%`), hardcoded `68% / B+` report preview, unclickable feature & career cards (career cards have hover borders), empty footer (no links), header wrapping on 375px mobile, RadarChart label clipping on 375px mobile, invalid `<button>` inside `<a>` links. |
| `/login` | `LoginPage` | `PublicOnlyRoute` | **Broken UI / Works w/ Supabase** | Shows yellow "Supabase Configuration Required" banner when unconfigured. Show-password eye button (`top-8.5` — invalid Tailwind class) renders **below** the password input box. Uses `react-hook-form` + Zod. |
| `/signup` | `SignupPage` | `PublicOnlyRoute` | **Broken UI / Partial** | Same misaligned eye button below password input. Navigates to `/onboarding` on instant signup without calling `refreshProfile()`. Allows selecting `learner` or `trainer`, though trainers later get `403` on admin competency/course mutations. |
| `/forgot-password` | `ForgotPasswordPage` | Public (unguarded) | **Partial** | Works with Supabase, but lacks the "Supabase Configuration Required" banner when unconfigured, and has no guard if already logged in. |
| `/reset-password` | `ResetPasswordPage` | Public | **Partial** | Eye toggle is inside the input (`top-8`), but lacks `aria-label`, lacks brand header/back link, lacks Supabase config warning, and redirects to `/dashboard` after `2500ms`. |
| `/auth/callback` | `AuthCallbackPage` | Public | **Buggy** | `useEffect` depends on unstable `refreshProfile` from `useAuth()`, causing repeated execution on context updates. Navigates unconditionally to `/dashboard` instead of checking `isOnboarded` first. |
| `/onboarding` | `OnboardingPage` | `ProtectedRoute` | **Buggy** | Does not redirect to `/dashboard` if `profile?.isOnboarded` is already `true`. Ignores errors when loading `/competency/roles` or `/competency/skills` (if API fails, steps 2 & 3 render empty with no error/retry state, and `selectedRoleId` stays `''` causing submit validation failure). Step 3 hardcodes `.slice(0, 7)` of all skills rather than the selected target role's required skills. |
| `/dashboard` | `DashboardPage` | `ProtectedRoute` | **Partial / Broken Links** | Falls back to fake `readiness = 65` and `'50+'` when API fails or `totalCoursesAvailable` is missing. Swallows `/analytics/learner` errors with no error UI. Renders broken `suggestedNextActions` links (`/courses/:id`, `/quizzes/generator`, ignored `?skillId=`). Does not render `quizScoreHistory` or `recentAssessments` returned by API. |
| `/assessments` | `AssessmentsPage` | `ProtectedRoute` | **Broken for 20/27 Skills** | Infinite spinner (`questions.length === 0`) for the 20 skills without seeded questions. Ignores `?skillId=` query param. No error state if initial fetch, question fetch, or `submitTest` fails. |
| `/courses` | `CoursesPage` | `ProtectedRoute` | **Broken Enrollment / Search** | Behind `ProtectedRoute` even though LandingPage promotes "Explore Roles & Courses" to logged-out visitors and `GET /api/v1/courses` is public. Search does not search `skillsCovered` despite placeholder claiming it does. `"Add to My Learning Path"` does not actually add non-path courses to Learning Path and uses `alert()`. No error state or pagination UI (`limit=50` truncates 61 courses!). |
| `/learning-path` | `LearningPathPage` | `ProtectedRoute` | **Partial / Buggy** | Only shows the 5 auto-recommended courses; manually enrolled courses never appear. `Recalibrate` wipes `LearningPathItem` statuses instead of syncing with `Enrollment`. No empty or error state if API fails. |
| `/quizzes` | `QuizzesPage` | `ProtectedRoute` | **Empty by Default / Buggy** | `seed.ts` seeds 0 quizzes, so page is empty initially. Swallows load/submit errors (showing empty state on error). `creationMode` `'topic'` state exists but has no tab. `timeSpent` is always `0` (timer never runs). Uses `alert()` on PDF export error. |
| `/profile` | `ProfilePage` | `ProtectedRoute` | **Buggy** | `useState(profile?.fullName || '')` runs once on mount — if `profile` loads asynchronously or isn't synced yet, fields remain blank. Missing `currentStatus` and `careerGoals` inputs. Changing `preferredLanguage` does not update `i18n.changeLanguage()`. Uses `alert()` on error. |
| `/admin` | `AdminDashboardPage` | `ProtectedRoute(['admin','trainer'])` | **Faked Metrics** | Displays hardcoded `avgPlatformReadiness` (`68%` when `totalLearners > 0`). No error state if `/analytics/admin` fails. |
| `/admin/competency` | `CompetencyManagerPage` | `ProtectedRoute(['admin','trainer'])` | **Incomplete / Stubs** | `Add Career Role` hardcodes `skills.slice(0, 4)` instead of letting admin choose skills/proficiencies. No UI to create/edit/delete Skills or Domains, or edit/delete Roles (despite API endpoints existing). Unused `Edit2`, `Trash2`, `Search`, `Sliders` imports. `trainer` gets `403` on POST because backend uses `requireAdmin`. |
| `/admin/courses` | `CourseManagerPage` | `ProtectedRoute(['admin','trainer'])` | **Partial** | Can list, add, and delete courses, but no Edit UI (despite `PUT /courses/:id` existing), no Zod/URL validation in form, `skillsCovered` doesn't sync `CourseSkill`, uses `alert()`/`confirm()`, and `trainer` gets `403` from `requireAdmin`. |
| `/admin/quizzes` | `QuizManagerPage` | `ProtectedRoute(['admin','trainer'])` | **Partial** | Can publish/unpublish and delete quizzes, but has no loading skeleton, no empty/error states, no quiz preview modal, and uses `alert()`/`confirm()`. |
| `/admin/learners` | `AdminDashboardPage` | `ProtectedRoute(['admin','trainer'])` | **Stub / Broken** | Sidebar says `"Learner Cohorts"`, route renders `AdminDashboardPage` identically — there is no learner cohort table or user management page. |
| `*` (404) | `<Navigate to="/" />` | Public | **Stub / Silent Redirect** | Unknown paths (including `/courses/:id` and `/quizzes/generator`) silently bounce to `/` instead of showing a proper 404 page. |

---

## 2. Every Link & Button Audit

### Navbar (`apps/web/src/components/layout/Navbar.tsx`)
- **Brand logo/text** -> `/` (Works, but wraps vertically into 4 lines at 375px viewport, overflowing header).
- **Logged-in desktop links** (`hidden md:flex`):
  - `Dashboard` -> `/dashboard`
  - `Assessments` -> `/assessments`
  - `Course Catalogue` -> `/courses`
  - `Learning Path` -> `/learning-path`
  - `AI Quizzes` -> `/quizzes`
  - `Admin Studio` (if `admin` or `trainer`) -> `/admin`
  - **Mobile bug:** Completely hidden below `md` (`768px`) with no hamburger menu or mobile drawer!
- **Language Toggle (`हिन्दी` / `EN`)** -> Switches `i18n` language (`en` <-> `hi`) and saves `skill_setu_lang` to `localStorage`. *Issue:* Only `LandingPage`, `Navbar`, `Sidebar`, and 6 keys on `DashboardPage` use `t()`; all other pages/labels remain hardcoded in English.
- **Theme Toggle** -> Toggles `dark` class on `<html>` and saves `skill_setu_theme`. Works.
- **Profile Link** (`hidden sm:flex`) -> `/profile` (hidden on `<640px` mobile!).
- **Log Out Button** -> Calls `signOut()` and `navigate('/login')`.
- **Logged-out Buttons:** `Log In` -> `/login`, `Get Started` -> `/signup`. Both nest `<Button>` inside `<Link>` (`<button>` inside `<a>`, invalid HTML) and wrap to 2 lines on 375px mobile.

### Sidebar (`apps/web/src/components/layout/Sidebar.tsx`)
- Completely hidden on mobile (`hidden md:flex`), no mobile drawer.
- **Learner mode:** Links to `/dashboard`, `/assessments`, `/courses`, `/learning-path`, `/quizzes`, `/profile`.
- **Admin mode:** Links to `/admin`, `/admin/competency`, `/admin/courses`, `/admin/quizzes`, `/admin/learners` (stub -> renders `AdminDashboardPage`).
- **Role Switcher Card:** Links to `/dashboard` (when in admin mode) or `/admin` (when in learner mode).

### LandingPage (`apps/web/src/pages/LandingPage.tsx`)
- `Start Skill Diagnostic` -> `/signup` (nested `<button>` inside `<a>`).
- `Explore Roles & Courses` -> `/courses` (nested `<button>` inside `<a>`; redirects to `/login` when logged out!).
- **4 Feature Cards** (`Diagnostic Assessments`, `AI Quiz Generator`, `Curated Free Courses`, `Adaptive Learning Path`) -> Non-interactive `<div>`s.
- **3 Career Cards** (`Full-Stack Developer`, `Data Analyst`, `ML Engineer`) -> **Dead `<div>`s** with hover border styling (`hover:border-[#C2410C]/50`) that do nothing on click.
- **Footer** -> Text only, zero links (no navigation, privacy/terms, or contact/support).

### DashboardPage (`apps/web/src/pages/learner/DashboardPage.tsx`)
- `Take Diagnostic` -> `/assessments`
- `Generate Quiz` -> `/quizzes`
- `View All Gaps` -> `/assessments`
- `Suggested Next Actions` (from `/analytics/learner`):
  - Card 1 -> `/assessments?skillId=...` (`skillId` query param is ignored by `AssessmentsPage`).
  - Card 2 -> `/courses/:id` (**BROKEN: 404 -> redirects to `/`**).
  - Card 3 -> `/quizzes/generator` (**BROKEN: 404 -> redirects to `/`**).
- `Browse Catalogue` -> `/courses`
- `View Track` on recommended course cards -> External `destinationUrl` (`target="_blank"`).

### Other Pages' Buttons & Actions
- **AssessmentsPage:** Domain filter pills, `Start Diagnostic` / `Re-assess` (modal spins forever on 20/27 skills), `Previous` / `Next Question` / `Submit Assessment` / `Close & Update Skill Dashboard`.
- **CoursesPage:** Search submit, Difficulty/Language/Free filters, Card title / `Details` (opens modal), External link icon (`destinationUrl`), `Add to My Learning Path` (broken: doesn't add to `LearningPathItem`, uses `alert()`), `Go to course on <provider>`.
- **LearningPathPage:** `Recalibrate` (`POST /learning-paths/regenerate`), `Not Started` / `In Progress` / `Completed` buttons (`POST /learning-paths/progress`), `Launch Course on <provider>`.
- **QuizzesPage:** `Create New AI Quiz`, `Generate Your First Quiz`, Modal tabs (`Upload File`, `Paste Notes / Text` — `'topic'` missing), File dropzone, `Cancel` / `Generate Quiz with Gemini`, `PDF Export`, `Attempt Quiz`, `Previous` / `Next` / `Submit Quiz`, `Export Quiz PDF` / `Done`.
- **ProfilePage:** `Save Changes` (`PUT /profile`).
- **AIChatDrawer:** Floating `Ask AI Mentor` button, Close `X`, 3 Quick query buttons, Send button.
- **Admin Pages:** `Manage Competencies` (`/admin/competency`), `Manage Courses` (`/admin/courses`), `Add Career Role`, Role/Skill/Domain tabs, `Add Learning Track`, External link & Delete icons, Publish/Unpublish & Delete quiz icons.

---

## 3. API Endpoints Audit (`apps/api/src/routes/v1/*` & `app.ts`)

| Endpoint | Method | Auth / RBAC | Used by Frontend? | Status & Issues |
|---|---|---|---|---|
| `/health`, `/api/health`, `/api/v1/health` | `GET` | Public | Unused | **Working** (returns 200 JSON). |
| `/api/docs` | `GET` | Public | Unused | **Working** (returns JSON endpoint catalog). |
| `/api/v1/auth/me` | `GET` | `authenticate` | Yes (`AuthContext`) | **Failing without DB / No try-catch** (crashes Express on Prisma error). |
| `/api/v1/auth/bootstrap-admin` | `POST` | Public (secretKey or 0 admins) | Unused | **Risky / No try-catch**: creates synthetic `'admin-' + Date.now()` ID if user doesn't exist, which won't match Supabase Auth UUID. |
| `/api/v1/profile` | `GET` | `authenticate` | Yes (`Assessments`, `Profile`) | **No try-catch** (crashes on DB error). |
| `/api/v1/profile/onboarding` | `POST` | `authenticate` | Yes (`OnboardingPage`) | **Buggy / No try-catch**: overwrites `effectiveScore` to `selfAssessedLevel` even if `verifiedScore` exists. |
| `/api/v1/profile` | `PUT` | `authenticate` | Yes (`ProfilePage`) | **Buggy / No try-catch**: uses `.update()` instead of `.upsert()`, failing with Prisma `P2025` if profile row doesn't exist yet. |
| `/api/v1/competency/domains` | `GET` | Public | Yes (`CompetencyManager`) | **No try-catch**. |
| `/api/v1/competency/skills` | `GET` | Public | Yes (`Onboarding`, `Assessments`, `CompetencyManager`) | **No try-catch**. |
| `/api/v1/competency/roles` | `GET` | Public | Yes (`Onboarding`, `Profile`, `CompetencyManager`) | **No try-catch**. |
| `/api/v1/competency/roles/:id` | `GET` | Public | **Unused** | **No try-catch**. |
| `/api/v1/competency/domains` | `POST` | `requireAdmin` | **Unused** | **RBAC mismatch** (blocks `trainer`), no try-catch. |
| `/api/v1/competency/domains/:id` | `PUT`, `DELETE` | `requireAdmin` | **Unused** | No try-catch; Prisma errors crash Express. |
| `/api/v1/competency/skills` | `POST` | `requireAdmin` | **Unused** | **RBAC mismatch** (blocks `trainer`), no try-catch. |
| `/api/v1/competency/skills/:id` | `PUT`, `DELETE` | `requireAdmin` | **Unused** | No try-catch. |
| `/api/v1/competency/roles` | `POST` | `requireAdmin` | Yes (`CompetencyManager`) | **RBAC mismatch** (blocks `trainer`), no try-catch on duplicate code (`P2002`). |
| `/api/v1/competency/roles/:id` | `PUT`, `DELETE` | `requireAdmin` | **Unused** | No Zod validation on `PUT`, no try-catch. |
| `/api/v1/assessment/questions/:skillId` | `GET` | `authenticate` | Yes (`AssessmentsPage`) | **Incomplete data / Bug**: returns `[]` for 20/27 skills; leaks `explanation` before submission; no try-catch. |
| `/api/v1/assessment/submit` | `POST` | `authenticate` | Yes (`AssessmentsPage`) | **Buggy / No try-catch**: if `answers` is empty or invalid questionIds, records `0/0` score `0%` (`assessedLevel: 1`) instead of rejecting; no try-catch. |
| `/api/v1/assessment/history` | `GET` | `authenticate` | Yes (`AssessmentsPage`) | **No try-catch**. |
| `/api/v1/gap-analysis` | `GET` | `authenticate` | **Unused** | Working logic (cached Gemini summary + fallback), but bypassed by `/analytics/learner`. |
| `/api/v1/courses` | `GET` | Public | Yes (`CoursesPage`, `CourseManager`) | **Buggy / No try-catch**: `search` ignores `skillsCovered`; `limit` defaults to 20 (61 courses exist). |
| `/api/v1/courses/recommendations` | `GET` | `authenticate` | **Unused** | Uses broken skill-code matching in `recommendationEngine.ts`. |
| `/api/v1/courses/:id` | `GET` | Public | **Unused** | **No try-catch**. |
| `/api/v1/courses` | `POST` | `requireAdmin` | Yes (`CourseManager`) | **Buggy / RBAC mismatch**: no Zod validation, doesn't create `CourseSkill` records, ID collision risk on 36-char slice, blocks `trainer`, no try-catch. |
| `/api/v1/courses/:id` | `PUT` | `requireAdmin` | **Unused** | **Security/Validation bug**: passes raw `req.body` directly to `prisma.course.update`, no try-catch. |
| `/api/v1/courses/:id` | `DELETE` | `requireAdmin` | Yes (`CourseManager`) | **RBAC mismatch** (blocks `trainer`), no try-catch. |
| `/api/v1/learning-paths` | `GET` | `authenticate` | Yes (`LearningPathPage`) | **Buggy / No try-catch**: ignores manually enrolled courses not in `LearningPathItem`. |
| `/api/v1/learning-paths/regenerate` | `POST` | `authenticate` | Yes (`LearningPathPage`) | **Buggy**: resets item statuses to `'not_started'` instead of preserving `Enrollment` progress; doesn't update `totalEstimatedHours` on existing `LearningPath`. |
| `/api/v1/learning-paths/progress` | `POST` | `authenticate` | Yes (`CoursesPage`, `LearningPathPage`) | **Buggy**: no Zod validation, crashes if `courseId` invalid, does **not** add `LearningPathItem` when enrolling from `CoursesPage`. |
| `/api/v1/quizzes/upload` | `POST` | `authenticate` | Yes (`QuizzesPage`) | **Buggy**: `.ppt` is in `ALLOWED_EXTENSIONS` but `extractTextFromBuffer` throws `Unsupported file type: .ppt`; `.pptx` returns fake string on parse failure. |
| `/api/v1/quizzes/generate` | `POST` | `authenticate` + `aiRateLimiter` | Yes (`QuizzesPage`) | Works with valid `GEMINI_API_KEY`, but `GEMINI_TIMEOUT_MS=10000` is tight for multi-question JSON generation. |
| `/api/v1/quizzes` | `GET` | `authenticate` | Yes (`QuizzesPage`, `QuizManager`) | **No try-catch**; returns `[]` on fresh seeded DB (0 seeded quizzes). |
| `/api/v1/quizzes/:id` | `GET` | `authenticate` | Yes (`QuizzesPage`) | **Authz bug / No try-catch**: learners can fetch unpublished quizzes (`isPublished: false`) by ID. |
| `/api/v1/quizzes/submit` | `POST` | `authenticate` | Yes (`QuizzesPage`) | **No try-catch** around `submitQuizAttemptSchema.parse()`. |
| `/api/v1/quizzes/:id/export-pdf` | `GET` | `authenticate` | Yes (`QuizzesPage`) | **i18n/Font bug / No try-catch**: `jsPDF` `helvetica` font cannot render Hindi Devanagari characters. |
| `/api/v1/quizzes/:id` | `PUT`, `DELETE` | `requireTrainerOrAdmin` | Yes (`QuizManagerPage`) | **Authz bug / No try-catch**: trainers can edit/delete quizzes created by any other user/admin; `PUT` has no Zod validation. |
| `/api/v1/assistant/chat` | `POST` | `authenticate` + `aiRateLimiter` | Yes (`AIChatDrawer`) | **Buggy / No try-catch**: Zod/Prisma errors crash Express; Gemini failures return a fake-looking normal message; no conciseness limit in prompt. |
| `/api/v1/assistant/history` | `GET` | `authenticate` | **Unused** | **No try-catch**. |
| `/api/v1/analytics/learner` | `GET` | `authenticate` | Yes (`DashboardPage`) | **Buggy / No try-catch**: emits dead links (`/courses/:id`, `/quizzes/generator`), omits `totalCoursesAvailable`, returns unused `quizScoreHistory`/`recentAssessments`. |
| `/api/v1/analytics/admin` | `GET` | `requireTrainerOrAdmin` | Yes (`AdminDashboardPage`) | **Faked metrics / No try-catch**: hardcodes `avgPlatformReadiness = 68` and `domainDistribution.learnerCount = Math.round(totalLearners * 0.4)`. |

---

## 4. Faked, Hardcoded, or Incomplete Features

- **`LandingPage.tsx`:**
  - `50+ Curated Free Tracks` (actual seeded count is 61), `98.4% Gap Precision` (unverified marketing metric).
  - `sampleRadarData`, `68%` / `B+` readiness badge, 3 ranked gaps, and AI synthesis paragraph are completely static mock previews (though labeled "Preview").
  - 3 Target Career cards have hardcoded competency counts (`8`, `6`, `7`) and are non-clickable.
- **`DashboardPage.tsx`:**
  - `const readiness = stats?.overallReadiness ?? 65;` — silently displays a fake `65%` readiness score if `stats` is null/failed.
  - `stats?.totalCoursesAvailable || '50+'` — `totalCoursesAvailable` is never returned by `/analytics/learner`, so `'50+'` is always shown.
- **`analyticsController.ts` (`getAdminAnalytics`):**
  - Line 201: `const avgPlatformReadiness = totalLearners > 0 ? 68 : 0;` — hardcoded fake `68%` readiness instead of computing actual readiness across learners.
  - Line 197: `learnerCount: Math.round(totalLearners * 0.4)` — fake 40% estimate per domain (and `domainDistribution` isn't even rendered on `AdminDashboardPage`).
- **`fileExtractionService.ts`:**
  - Line 70: returns `'Presentation content successfully extracted.'` if a `.pptx` fails zip parsing or has no slide XML text, feeding fake placeholder text to Gemini instead of throwing an error.
- **`assistantController.ts`:**
  - Line 75: catches Gemini errors and saves/returns a disguised fallback message as a normal assistant reply instead of surfacing a clear error/retry state.
- **`CompetencyManagerPage.tsx`:**
  - `handleCreateRole` ignores role skill selection and silently attaches `skills.slice(0, 4)` with hardcoded `requiredProficiency: 3`, `priority: 'must_have'`, `weight: 1.0`.
- **Test-Only Mocks (`apps/api/src/middleware/auth.ts`, `aiService.ts`):**
  - `test-admin-token` / `test-trainer-token` / `test-learner-token` and deterministic AI fixtures are gated behind `NODE_ENV === 'test' || VITEST === 'true'`.

---

## 5. Console, Network, TypeScript, Lint & Build Findings

### Live Runtime Check (`http://localhost:5173` & `http://localhost:5000`)
- **Frontend (`vite` on `:5173`):**
  - Logged-out public pages (`/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`) rendered with HTTP `200`, `0` browser console errors, and `0` failed browser network requests.
  - `/courses`, `/assessments`, `/learning-path`, `/quizzes`, `/profile`, `/dashboard`, `/onboarding`, and `/admin/*` redirected to `/login` when logged out.
  - `/auth/callback` displayed `"Authentication Failed — No active session could be retrieved. Please try signing in again."`
  - `/does-not-exist` redirected to `/` without a 404 screen.
- **API (`tsx watch src/server.ts` on `:5000`):**
  - `GET /health` -> `200 OK` (`{"status":"healthy",...}`)
  - `GET /api/docs` -> `200 OK`
  - `GET /api/v1/competency/roles` & `GET /api/v1/courses` -> **Server crashed (`fetch failed` / connection reset)** with unhandled `PrismaClientInitializationError` (`Environment variable not found: DATABASE_URL`) because controller functions have no `try/catch`.

### Build, Typecheck, Test & Lint Checks
- **`npm run typecheck`:** Passed (`0` errors across `@skill-setu/shared`, `@skill-setu/api`, `@skill-setu/web`).
- **`npm run test`:** Passed (`32` API tests in 7 files, `7` Web tests in 3 files). Note: API tests mock auth tokens and Gemini responses and do not exercise live Supabase or PostgreSQL queries; `recommendation.test.ts` uses skill codes as `skillId` instead of DB UUIDs, masking the production skill-matching bug.
- **`npm run lint`:** **No-op!** Exits `0` immediately because none of the workspace `package.json` files define a `"lint"` script.
- **`npm run build`:** Passed (`tsc` + `vite build`), but produces a single large JS bundle **`dist/assets/index-x36D2quo.js` (1,539.59 kB / 389.57 kB gzip)** triggering Vite's `> 500 kB` chunk-size warning (no lazy route splitting, Recharts + jsPDF + Supabase all bundled eagerly).

---

## 6. Design System & Accessibility Gaps (vs. Phase 3 Requirements)

- **Typography mismatch:** Currently uses **Fraunces** + **DM Sans** (`index.html`, `tailwind.config.js`, `index.css`) instead of **Newsreader** (serif headings) + **Manrope** (body text) with warm cream, terracotta, and navy accents.
- **Form/Modal Accessibility:**
  - `Modal.tsx` has no `role="dialog"`, `aria-modal="true"`, Escape-key close handler, backdrop click close, or focus trap; its close `X` button lacks `aria-label`.
  - `LoginPage.tsx` and `SignupPage.tsx` eye-toggle buttons misalign below the input (`top-8.5` is not a valid Tailwind utility class).
  - `ResetPasswordPage.tsx` eye-toggle lacks `aria-label`.
  - `Navbar.tsx` and `LandingPage.tsx` nest `<button>` inside `<a>` (`<Link><Button /></Link>`), violating HTML5 interactive-content rules.
  - `OnboardingPage.tsx`, `CoursesPage.tsx`, `QuizzesPage.tsx`, `ProfilePage.tsx`, `CompetencyManagerPage.tsx`, `CourseManagerPage.tsx` have raw `<select>` and `<textarea>` elements lacking `htmlFor`/`id` label associations and validation error states.
- **No Shared Toast / Feedback System:** Several pages (`CoursesPage`, `ProfilePage`, `QuizzesPage`, `CompetencyManagerPage`, `CourseManagerPage`, `QuizManagerPage`) use blocking browser `alert()` and `confirm()` dialogs.

---

## 7. Prisma Schema Review (`apps/api/prisma/schema.prisma`)

- All core models (`User`, `Profile`, `Domain`, `Skill`, `Role`, `RoleSkillRequirement`, `UserSkill`, `Assessment`, `AssessmentQuestion`, `AssessmentAttempt`, `AssessmentAnswer`, `Course`, `CourseSkill`, `Enrollment`, `LearningPath`, `LearningPathItem`, `Upload`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `QuizAttemptAnswer`, `ChatMessage`) are already present in `schema.prisma` and `migrations/20261011000000_init/migration.sql`.
- **No database schema changes are strictly required** for Phase 2 functionality:
  - Enrolling in a course from `CoursesPage` can create/upsert both `Enrollment` and `LearningPathItem` (on the user's active `LearningPath`) using the existing tables.
  - Seeding diagnostic questions for all 27 skills and sample published quizzes uses existing `AssessmentQuestion`, `Quiz`, and `QuizQuestion` tables.
  - Note: `Assessment` model (`schema.prisma:173-184`) is completely unused in the codebase (questions link directly to `Skill` via `skillId`).
