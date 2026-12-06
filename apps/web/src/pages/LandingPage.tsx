import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { buttonVariants } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../lib/usePageMeta';
import {
  Sparkles,
  ArrowRight,
  Target,
  BookOpen,
  FileText,
  BrainCircuit,
  TrendingUp
} from 'lucide-react';

const CompetencyRadarChart = lazy(() =>
  import('../components/charts/CompetencyRadarChart').then((m) => ({
    default: m.CompetencyRadarChart
  }))
);

const sampleRadarData = [
  { skill: 'TypeScript', current: 2, required: 4 },
  { skill: 'React', current: 3, required: 4 },
  { skill: 'Node.js', current: 2.5, required: 4 },
  { skill: 'System Design', current: 1.5, required: 3 },
  { skill: 'SQL', current: 3.5, required: 4 },
  { skill: 'Security', current: 2, required: 3 }
];

export function LandingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  usePageMeta(
    t('landing.pageTitle', 'Skill Setu — AI Skill Intelligence & Learning Platform'),
    t(
      'landing.metaDescription',
      'Assess verified competencies, map skill gaps for target tech careers, follow free curated courses, and generate AI practice quizzes.'
    )
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main id="main-content" className="flex-1 flex flex-col">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 px-4 sm:px-6 max-w-7xl mx-auto w-full editorial-enter">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[38rem] rounded-full bg-[#C2410C]/10 blur-3xl dark:bg-[#C2410C]/15"
          />
          <div className="flex flex-col items-center text-center space-y-6 max-w-4xl mx-auto">
            <Badge variant="default" className="px-3.5 py-1 text-xs uppercase tracking-wider font-semibold">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {t('landing.badge')}
            </Badge>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold tracking-tight text-foreground leading-[1.1]">
              {t('landing.title')}
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl font-normal leading-relaxed">
              {t('landing.subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 w-full sm:w-auto">
              <Link
                to={user ? '/dashboard' : '/signup'}
                className={buttonVariants({ size: 'lg', className: 'w-full sm:w-auto px-8 text-base shadow-md font-semibold' })}
              >
                {user ? t('landing.ctaDashboard', 'Open My Dashboard') : t('landing.ctaStart')}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
              <Link
                to="/courses"
                className={buttonVariants({ variant: 'outline', size: 'lg', className: 'w-full sm:w-auto px-6 text-base' })}
              >
                {t('landing.ctaExplore')}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-10 border-t border-border/80 w-full max-w-xl text-center tabular-nums">
              <div>
                <div className="text-xl sm:text-3xl font-serif font-bold text-foreground">27</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t('landing.statSkills', 'Verified Skills')}</div>
              </div>
              <div>
                <div className="text-xl sm:text-3xl font-serif font-bold text-[#C2410C] dark:text-orange-400">1 – 5</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t('landing.statScale', 'Proficiency Scale')}</div>
              </div>
              <div>
                <div className="text-xl sm:text-3xl font-serif font-bold text-foreground">6</div>
                <div className="text-xs text-muted-foreground mt-0.5">{t('landing.statRoles', 'Career Role Benchmarks')}</div>
              </div>
            </div>
          </div>

          {/* Sample Product Preview */}
          <div className="mt-14 sm:mt-20 rounded-2xl border border-border bg-card p-5 sm:p-10 shadow-elevated max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 border-b border-border gap-4">
              <div>
                <Badge variant="outline" className="mb-2 text-[10px] uppercase tracking-wider">
                  {t('landing.previewBadge', 'Sample Preview — Illustrative Report')}
                </Badge>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">
                  {t('landing.previewTitle', 'Example: Full-Stack Developer Skill Audit')}
                </h2>
              </div>
              <div className="text-left md:text-right">
                <div className="text-xs text-muted-foreground">
                  {t('landing.previewScoreLabel', 'Sample Readiness Score')}
                </div>
                <div className="text-2xl font-bold font-serif text-[#C2410C] dark:text-orange-400">68%</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
              {/* Lazy-loaded Radar Chart */}
              <div className="lg:col-span-6 flex flex-col items-center justify-center bg-background/50 rounded-xl p-3 sm:p-4 border border-border/60">
                <span className="text-xs font-semibold text-muted-foreground mb-2 text-center">
                  {t('landing.previewChartLabel', 'Sample Competency Mapping (1 to 5 Scale)')}
                </span>
                <Suspense
                  fallback={
                    <div
                      aria-label="Loading chart"
                      className="w-full h-64 rounded-xl bg-muted/50 animate-pulse"
                    />
                  }
                >
                  <CompetencyRadarChart
                    data={sampleRadarData}
                    currentName={t('landing.previewCurrent', 'Sample Current')}
                    requiredName={t('landing.previewRequired', 'Role Benchmark')}
                    heightClass="h-64"
                  />
                </Suspense>
                <div className="flex items-center gap-6 text-xs text-muted-foreground mt-2">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#C2410C]" /> {t('landing.previewCurrent', 'Sample Current')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#1B2A4A] dark:bg-blue-400" /> {t('landing.previewRequired', 'Role Benchmark')}
                  </span>
                </div>
              </div>

              {/* Gap Table & Summary */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    {t('landing.previewRankedTitle', 'Example Ranked Priority Gaps')}
                  </h3>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">System Design &amp; Scalability</div>
                        <div className="text-xs text-muted-foreground">Current: 1.5/5 • Required: 3.0/5</div>
                      </div>
                      <Badge variant="critical">Gap -1.5</Badge>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">TypeScript &amp; JavaScript</div>
                        <div className="text-xs text-muted-foreground">Current: 2.0/5 • Required: 4.0/5</div>
                      </div>
                      <Badge variant="high">Gap -2.0</Badge>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">Application Security (OWASP)</div>
                        <div className="text-xs text-muted-foreground">Current: 2.0/5 • Required: 3.0/5</div>
                      </div>
                      <Badge variant="medium">Gap -1.0</Badge>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[#C2410C]/30 bg-[#C2410C]/5 text-xs text-foreground/90 space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-[#C2410C] dark:text-orange-400">
                    <BrainCircuit className="w-4 h-4" />
                    {t('landing.previewHowTitle', 'How Your Real Report Works')}
                  </div>
                  <p className="leading-relaxed text-muted-foreground">
                    {t(
                      'landing.previewHowDesc',
                      'Complete a quick profile and take diagnostic assessments to generate your real gap scores, personalized course roadmap, and concise AI Mentor guidance.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Pillars */}
        <section className="py-20 bg-secondary/40 border-y border-border px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                {t('landing.pillarsTitle', 'Built for precision learning, not aimless tutorials.')}
              </h2>
              <p className="text-muted-foreground mt-3 text-base">
                {t(
                  'landing.pillarsSubtitle',
                  'Skill Setu connects diagnostic testing with verified role benchmarks and free, curated learning tracks.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-xl border border-border bg-card">
                <div className="w-12 h-12 rounded-lg bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mb-4">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-foreground mb-2">
                  {t('landing.pillar1Title', 'Diagnostic Assessments')}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t(
                    'landing.pillar1Desc',
                    'Objective skill evaluations across 27 technical and product competencies using a weighted 1–5 proficiency formula.'
                  )}
                </p>
              </div>

              <div className="p-6 rounded-xl border border-border bg-card">
                <div className="w-12 h-12 rounded-lg bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-foreground mb-2">
                  {t('landing.pillar2Title', 'AI Quiz Generator')}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t(
                    'landing.pillar2Desc',
                    'Upload PDF, DOCX, PPTX, or TXT notes, or pick any topic, to generate interactive quizzes with printable PDF export.'
                  )}
                </p>
              </div>

              <div className="p-6 rounded-xl border border-border bg-card">
                <div className="w-12 h-12 rounded-lg bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mb-4">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-foreground mb-2">
                  {t('landing.pillar3Title', 'Curated Free Courses')}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t(
                    'landing.pillar3Desc',
                    'Curated learning tracks from Microsoft Learn, freeCodeCamp, NPTEL, CS50, and Google Cloud mapped directly to your gaps.'
                  )}
                </p>
              </div>

              <div className="p-6 rounded-xl border border-border bg-card">
                <div className="w-12 h-12 rounded-lg bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-foreground mb-2">
                  {t('landing.pillar4Title', 'Adaptive Learning Path')}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t(
                    'landing.pillar4Desc',
                    'A structured, step-by-step roadmap tailored to your target role, priority gaps, and enrolled courses.'
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Target Careers Section */}
        <section className="py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <Badge variant="neutral" className="mb-2">{t('landing.careersBadge', 'Industry Benchmarks')}</Badge>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
              {t('landing.careersTitle', 'Target high-impact technology careers')}
            </h2>
            <p className="text-muted-foreground mt-2">
              {t('landing.careersSubtitle', "Explore curated courses mapped to each role's competency matrix.")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              to="/courses?search=React"
              className="block p-6 rounded-xl border border-border bg-card hover:border-[#C2410C] hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-serif font-bold text-lg text-foreground group-hover:text-[#C2410C] dark:group-hover:text-orange-400 transition-colors">
                  Full-Stack Developer
                </h3>
                <Badge variant="high">Very High Demand</Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                TypeScript, React, Node.js, relational schema design, system architecture, and OWASP application security.
              </p>
              <div className="text-xs font-semibold text-[#C2410C] dark:text-orange-400 inline-flex items-center gap-1">
                <span>{t('landing.exploreRoleCourses', 'Explore courses for this role')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>

            <Link
              to="/courses?search=SQL"
              className="block p-6 rounded-xl border border-border bg-card hover:border-[#C2410C] hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-serif font-bold text-lg text-foreground group-hover:text-[#C2410C] dark:group-hover:text-orange-400 transition-colors">
                  Data Analyst
                </h3>
                <Badge variant="default">High Demand</Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                Advanced SQL window functions, exploratory data analysis with Pandas, executive visualization, and BI modeling.
              </p>
              <div className="text-xs font-semibold text-[#C2410C] dark:text-orange-400 inline-flex items-center gap-1">
                <span>{t('landing.exploreRoleCourses', 'Explore courses for this role')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>

            <Link
              to="/courses?search=Machine%20Learning"
              className="block p-6 rounded-xl border border-border bg-card hover:border-[#C2410C] hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-serif font-bold text-lg text-foreground group-hover:text-[#C2410C] dark:group-hover:text-orange-400 transition-colors">
                  Machine Learning Engineer
                </h3>
                <Badge variant="critical">Critical Demand</Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                Python, machine learning foundations, Generative AI engineering, RAG pipelines, vector search, and deep learning.
              </p>
              <div className="text-xs font-semibold text-[#C2410C] dark:text-orange-400 inline-flex items-center gap-1">
                <span>{t('landing.exploreRoleCourses', 'Explore courses for this role')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
