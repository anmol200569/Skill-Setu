import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../lib/usePageMeta';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/ui/Button';
import { Compass, ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  const { user } = useAuth();
  const { t } = useTranslation();

  usePageMeta(
    t('notFound.pageTitle', 'Page Not Found — Skill Setu'),
    t('notFound.description', 'The requested Skill Setu page was not found.')
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
            {t('notFound.badge', '404 — Page Not Found')}
          </p>
          <h1 className="text-2xl font-serif font-bold text-foreground">
            {t('notFound.heading', "We couldn't find that page")}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t(
              'notFound.description',
              'The link you followed may be outdated or moved. Return to your workspace or explore the course catalogue.'
            )}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={user ? '/dashboard' : '/'}>
              <Button className="w-full sm:w-auto">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                {user ? t('notFound.goDashboard', 'Go to Dashboard') : t('notFound.backHome', 'Back to Home')}
              </Button>
            </Link>
            <Link to="/courses">
              <Button variant="outline" className="w-full sm:w-auto">
                {t('notFound.browseCourses', 'Browse Courses')}
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
