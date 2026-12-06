import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// Layouts & Guards (kept eager for fast shell render)
import { LearnerLayout } from './components/layout/LearnerLayout';
import { PublicOrLearnerLayout } from './components/layout/PublicOrLearnerLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { PublicOnlyRoute } from './components/layout/PublicOnlyRoute';

// Lazy-loaded Route Pages
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('./pages/SignupPage').then((m) => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

// Learner pages
const DashboardPage = lazy(() => import('./pages/learner/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const SkillGapsPage = lazy(() => import('./pages/learner/SkillGapsPage').then((m) => ({ default: m.SkillGapsPage })));
const AssessmentsPage = lazy(() => import('./pages/learner/AssessmentsPage').then((m) => ({ default: m.AssessmentsPage })));
const CoursesPage = lazy(() => import('./pages/learner/CoursesPage').then((m) => ({ default: m.CoursesPage })));
const CourseDetailPage = lazy(() => import('./pages/learner/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage })));
const LearningPathPage = lazy(() => import('./pages/learner/LearningPathPage').then((m) => ({ default: m.LearningPathPage })));
const QuizzesPage = lazy(() => import('./pages/learner/QuizzesPage').then((m) => ({ default: m.QuizzesPage })));
const ProfilePage = lazy(() => import('./pages/learner/ProfilePage').then((m) => ({ default: m.ProfilePage })));

// Admin pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminLearnersPage = lazy(() => import('./pages/admin/AdminLearnersPage').then((m) => ({ default: m.AdminLearnersPage })));
const CompetencyManagerPage = lazy(() => import('./pages/admin/CompetencyManagerPage').then((m) => ({ default: m.CompetencyManagerPage })));
const CourseManagerPage = lazy(() => import('./pages/admin/CourseManagerPage').then((m) => ({ default: m.CourseManagerPage })));
const QuizManagerPage = lazy(() => import('./pages/admin/QuizManagerPage').then((m) => ({ default: m.QuizManagerPage })));

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#C2410C]" />
        <span className="text-xs font-medium text-muted-foreground">Loading view...</span>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnlyRoute>
              <SignupPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />

        {/* Onboarding Wizard */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Public or Learner Course Browsing & Search */}
        <Route element={<PublicOrLearnerLayout />}>
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:id" element={<CourseDetailPage />} />
          <Route path="/search" element={<SearchPage />} />
        </Route>

        {/* Learner Protected Routes */}
        <Route
          element={
            <ProtectedRoute>
              <LearnerLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/skill-gaps" element={<SkillGapsPage />} />
          <Route path="/assessments" element={<AssessmentsPage />} />
          <Route path="/roadmap" element={<LearningPathPage />} />
          <Route path="/learning-path" element={<LearningPathPage />} />
          <Route path="/quizzes" element={<QuizzesPage key="list" />} />
          <Route path="/quizzes/generator" element={<QuizzesPage key="generator" openGenerator />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Admin Protected Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin', 'trainer']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route
            path="competency"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <CompetencyManagerPage />
              </ProtectedRoute>
            }
          />
          <Route path="courses" element={<CourseManagerPage />} />
          <Route path="quizzes" element={<QuizManagerPage />} />
          <Route path="learners" element={<AdminLearnersPage />} />
        </Route>

        {/* 404 Not Found */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
export default App;
