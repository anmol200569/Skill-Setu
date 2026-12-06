# Skill Setu (कौशल सेतु) — AI Skill Intelligence & Learning Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://react.js.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.19-lightgrey.svg)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.14-2D3748.svg)](https://www.prisma.io/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Postgres-3ECF8E.svg)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-AI%20Intelligence-4285F4.svg)](https://ai.google.dev/)

> **Skill Setu** is an AI-powered skill-gap and learning platform that connects objective competency diagnostics, curated free learning tracks, adaptive learning paths, and AI-generated practice quizzes.

---

## 1. Working Features

### Authentication & Role-Based Access
- Email/password signup, login, password reset, and Google OAuth 2.0 via **Supabase Auth**.
- Server-side JWT verification (`apps/api/src/middleware/auth.ts`) and RBAC across `learner`, `trainer`, and `admin`:
  - **Learners:** Onboarding wizard (auto-skipped once completed), Progress Dashboard, Diagnostic Assessments, Course Catalogue & Course Detail pages, Learning Path, AI Quizzes, Profile, and AI Mentor.
  - **Trainers:** All learner tools + Admin Analytics Hub, Learner Cohorts directory, Course Library management, and Quiz Governance.
  - **Admins:** All trainer capabilities + Competency Framework Studio (domains, skills, career roles).

### Skill Diagnostics & Gap Analysis
- **27 skills across 7 domains** and **6 benchmark career roles** (`Full-Stack Developer`, `Data Analyst`, `Machine Learning Engineer`, `Product Manager`, `Business Analyst`, `Cloud Solutions Architect`).
- **135 seeded diagnostic questions** (5 per skill) with verified 1–5 scoring:
  $$\text{Effective Proficiency} = 0.4 \times \text{SelfAssessedLevel} + 0.6 \times \text{DiagnosticVerifiedScore}$$
- Weighted gap calculation (`must_have` 1.5x, `good_to_have` 1.0x, `optional` 0.5x), interactive **Recharts Radar Chart**, and cached Gemini strategic summaries with deterministic fallbacks.

### Curated Course Catalogue & Learning Path
- **61 curated free courses** from **Microsoft Learn**, **Google Cloud Skills Boost**, **freeCodeCamp**, **NPTEL**, and **CS50** matched consistently via canonical skill codes (`ts-js`, `sys-design`, `adv-sql`, etc.).
- Publicly browsable `/courses` and `/courses/:id` pages with search, difficulty/language/free filters, and one-click **"Add to My Learning Path"** (`LearningPathItem` upsert + `Enrollment` sync).
- Step-by-step Learning Path with completion tracking and recalibration that preserves existing enrollment progress.

### AI Quiz Generator & Practice Quizzes
- **27 seeded practice quizzes** covering all 27 skills (`apps/api/prisma/seed-quizzes.ts`).
- Generate custom quizzes from **PDF, DOCX, PPTX, or TXT** uploads (up to 4 MB to fit Vercel's 4.5 MB request body limit; legacy binary `.ppt` rejected up front), pasted notes, or a topic prompt via Gemini (`gemini-3.8-flash` via `@google/genai`).
- Timed attempt player, weak-topic review, and **printable PDF export** with answer key (`jsPDF`).

### Contextual AI Mentor
- Slide-out mentor drawer (`AIChatDrawer`) powered by Gemini with learner role & top-gap context.
- Concise, bulleted responses rendered cleanly with safe Markdown (`MarkdownRenderer`), persistent conversation history, and explicit retry on network/service errors.

### Design & Accessibility
- Warm cream (`#FAF8F4`), terracotta (`#C2410C`), and navy (`#1B2A4A`) palette with **Newsreader** headings and **Manrope** body typography, plus light/dark mode and English/Hindi (`i18next`) toggle.
- Mobile hamburger navigation drawer, responsive tables/charts (`375px`, `768px`, `1280px`), keyboard-accessible modals (`Escape` + backdrop close), and route-level `React.lazy` code splitting.

---

## 2. Monorepo Structure

```
Skill-Setu/
├── api/                         # Vercel serverless Express entry
├── apps/
│   ├── api/                     # Express + Prisma REST API (/api/v1)
│   │   ├── prisma/              # schema.prisma, seed.ts, seedData.ts, seed-quizzes.ts
│   │   ├── src/
│   │   │   ├── controllers/     # REST handlers
│   │   │   ├── middleware/      # Auth, RBAC, RateLimiter, Zod, ErrorHandler
│   │   │   ├── routes/v1/       # Versioned routes wrapped in asyncHandler
│   │   │   └── services/        # Gemini AI, File Extraction, Gap & Rec Engines, PDF Export
│   │   └── tests/               # Vitest API unit & integration tests
│   └── web/                     # React 18 + Vite + Tailwind CSS SPA
│       └── src/
│           ├── components/      # UI primitives, Layouts, MarkdownRenderer, AIChatDrawer
│           ├── context/         # AuthContext (memoized profile sync)
│           ├── i18n/            # English & Hindi dictionaries
│           ├── lib/             # API client & Supabase client
│           └── pages/           # Lazy-loaded public, learner, and admin pages
├── packages/
│   └── shared/                  # Shared TypeScript interfaces & Zod schemas
├── scripts/
│   └── verify-routes.mjs        # Route & API smoke verification script
├── eslint.config.mjs            # Root ESLint flat config
└── .env.example                 # Environment variable template
```

---

## 3. Environment Variables

Copy `.env.example` to `.env` at the repo root (do **not** commit real credentials):

| Variable | Scope | Required | Description |
|---|---|---|---|
| `NODE_ENV` | API | Yes | `development`, `test`, or `production` |
| `PORT` | API | Yes | Express port (default `5000`) |
| `API_PREFIX` | API | Yes | API mount prefix (default `/api/v1`) |
| `CORS_ORIGIN` | API | Yes | Frontend origin (e.g. `http://localhost:5173`) |
| `DATABASE_URL` | API | Yes | PostgreSQL / Supabase pooler connection string |
| `DIRECT_URL` | API | Yes | Direct PostgreSQL connection string for Prisma |
| `SUPABASE_URL` | API | Yes | Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | API | Yes | Supabase anon/publishable key (used for `getUser(token)`) |
| `SUPABASE_SERVICE_ROLE_KEY` | API | Optional | Privileged Supabase key (server-side admin ops only) |
| `SUPABASE_JWT_SECRET` | API | Optional | Supabase JWT secret (reference) |
| `GEMINI_API_KEY` | API | Yes | Google AI Studio Gemini API key |
| `GEMINI_MODEL` | API | Yes | Active free-tier Gemini model (default `gemini-3.8-flash`) |
| `GEMINI_EMBEDDING_MODEL` | API | Optional | Gemini embedding model (default `gemini-embedding-001`) |
| `GEMINI_TIMEOUT_MS` | API | Optional | Gemini inference timeout in ms (default `15000`) |
| `GROQ_API_KEY` / `GROQ_MODEL` | API | Optional | Optional OpenAI-compatible fallback (`llama-3.3-70b-versatile`) |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` | API | Optional | Optional OpenAI-compatible fallback (`meta-llama/llama-3.3-70b-instruct:free`) |
| `INITIAL_ADMIN_EMAIL` | API | Optional | Email automatically promoted to `admin` on login/seed |
| `VITE_API_URL` | Web | Yes | API base URL (e.g. `http://localhost:5000/api/v1` or `/api/v1`) |
| `VITE_SUPABASE_URL` | Web | Yes | Supabase project URL for client auth |
| `VITE_SUPABASE_ANON_KEY` | Web | Yes | Supabase anon key for client auth |
| `VITE_APP_ENV` | Web | Optional | `development` or `production` |

---

## 4. Local Setup & Verification

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure `.env`:**
   ```bash
   cp .env.example .env
   ```
   Populate your **DEV** Supabase, PostgreSQL, and Gemini keys.

3. **Generate Prisma client, create SQL helper tables & seed the database:**
   *(Before deploying, you **must** run [docs/sql/rate_limit_counters.sql](docs/sql/rate_limit_counters.sql) and [docs/sql/module_enhancements.sql](docs/sql/module_enhancements.sql) in the Supabase SQL Editor / PostgreSQL to create `rate_limit_counters`, `embedding_cache`, and `profile_extras`. If deploying to Supabase without `prisma migrate`, also run `apps/api/prisma/migrations/20261011000000_init/migration.sql`.)*
   ```bash
   npm run prisma:generate
   npm run prisma:seed
   ```

4. **Start dev servers:**
   ```bash
   npm run dev        # API on :5000, Web on :5173
   ```

5. **Run quality checks:**
   ```bash
   npm run lint          # ESLint across shared, api, and web
   npm run typecheck     # TypeScript check across all workspaces
   npm run test          # Vitest suite (71 API tests + 17 Web tests)
   npm run build         # Full production build across all workspaces
   npm run verify:links  # Automated Playwright link, route & button audit across all roles
   ```

6. **Route smoke verification (while dev servers are running):**
   ```bash
   node scripts/verify-routes.mjs
   ```

7. **Security, Parity & UX Highlights:**
   - **Routes & Parity:** Includes `/skill-gaps`, `/roadmap` (alias to `/learning-path`), `/search`, `CompareRoleModal`, and `?roleId=` filtering on `/api/v1/courses/recommendations`.
   - **AI Mentor & Adaptive Learning:** Streaming SSE AI Mentor (`gemini-3.8-flash` + Groq/OpenRouter fallback, automatic `MAX_TOKENS` retry), adaptive diagnostic engine (LLM question generation + seeded bank fallback + dynamic difficulty stepping), and `gemini-embedding-001` course similarity scoring (`embedding_cache` JSONB + lexical fallback) powering Beginner-to-Advanced learning paths.
   - **Polish & Accessibility:** Global `ErrorBoundary`, lazy-loaded Recharts radar chart, dynamic page titles/meta descriptions, bilingual EN/HI UI (`hi.json`/`en.json` parity-tested), `prefers-reduced-motion` support, keyboard-accessible dropzones, and empty-state CTAs.
   - **Cost Protection & Safety:** Persistent Postgres-backed (`rate_limit_counters` via [docs/sql/rate_limit_counters.sql](docs/sql/rate_limit_counters.sql) — **must be run before deploying**, with automatic fail-open in-memory fallback) per-user minute rate limits and daily caps on AI Mentor (`10/min`, `40/day`) and AI Quiz (`5/min`, `15/day`), strict `4 MB` `.pdf`/`.docx`/`.pptx`/`.txt` client+server upload validation, strict production CORS (`CORS_ORIGIN` + `https://turbo-amber-ue8igyf.vercel.app`), and project-scoped `*.vercel.app` CORS in Vercel Preview deployments.

---

## License

MIT License.
