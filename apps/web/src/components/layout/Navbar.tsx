import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Button, buttonVariants } from '../ui/Button';
import {
  Globe,
  Moon,
  Sun,
  LogOut,
  User as UserIcon,
  Shield,
  Menu,
  X,
  LayoutDashboard,
  Target,
  BookOpen,
  Route,
  Sparkles,
  Layers,
  GraduationCap,
  Users,
  TrendingUp
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { NavbarSearch } from './NavbarSearch';

interface NavbarProps {
  mode?: 'learner' | 'admin';
}

export function Navbar({ mode = 'learner' }: NavbarProps) {
  const { user, role, signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(nextLang);
    localStorage.setItem('skill_setu_lang', nextLang);
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('skill_setu_theme', isDark ? 'dark' : 'light');
  };

  const learnerLinks = [
    { name: t('nav.dashboard'), to: '/dashboard', icon: LayoutDashboard },
    { name: t('nav.skillGaps'), to: '/skill-gaps', icon: TrendingUp },
    { name: t('nav.learningPath'), to: '/roadmap', icon: Route },
    { name: t('nav.courses'), to: '/courses', icon: BookOpen },
    { name: t('nav.assessments'), to: '/assessments', icon: Target },
    { name: t('nav.quizzes'), to: '/quizzes', icon: Sparkles },
    { name: t('nav.profile'), to: '/profile', icon: UserIcon }
  ];

  const adminLinks = [
    { name: 'Analytics Hub', to: '/admin', icon: LayoutDashboard },
    ...(role === 'admin'
      ? [{ name: 'Competency Framework', to: '/admin/competency', icon: Layers }]
      : []),
    { name: 'Course Library', to: '/admin/courses', icon: GraduationCap },
    { name: 'Quiz Management', to: '/admin/quizzes', icon: Sparkles },
    { name: 'Learner Cohorts', to: '/admin/learners', icon: Users }
  ];

  const mobileLinks = mode === 'admin' ? adminLinks : learnerLinks;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 shadow-card backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-[#C2410C] focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-white focus:outline-none"
      >
        {t('nav.skipToContent', 'Skip to main content')}
      </a>
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-3 sm:px-6 gap-2">
        {/* Left: Mobile Hamburger + Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? t('nav.closeMenu', 'Close navigation menu') : t('nav.openMenu', 'Open navigation menu')}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-1.5 sm:p-2 rounded-md border border-border hover:bg-muted text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <img src="/logo.svg" alt="Skill Setu" className="w-7 h-7 sm:w-8 sm:h-8 rounded-md shrink-0" />
            <div className="flex flex-col">
              <span className="font-serif text-base sm:text-xl font-bold tracking-tight text-foreground whitespace-nowrap leading-none">
                Skill Setu
              </span>
              <span className="hidden sm:block text-[10px] tracking-wider uppercase font-semibold text-[#C2410C] dark:text-orange-400 mt-0.5 whitespace-nowrap">
                AI Skill Intelligence
              </span>
            </div>
          </Link>
        </div>

        {/* Center Links (desktop) */}
        {user ? (
          <nav aria-label="Primary navigation" className="hidden xl:flex items-center gap-1.5 text-xs font-medium">
            {[
              { to: '/dashboard', label: t('nav.dashboard') },
              { to: '/skill-gaps', label: t('nav.skillGaps') },
              { to: '/roadmap', label: t('nav.learningPath') },
              { to: '/courses', label: t('nav.courses') },
              { to: '/assessments', label: t('nav.assessments') },
              { to: '/quizzes', label: t('nav.quizzes') },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-300 font-semibold'
                      : 'text-foreground/80 hover:text-[#C2410C] dark:hover:text-orange-300 hover:bg-muted/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {(role === 'admin' || role === 'trainer') && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#C2410C]/15 text-[#C2410C] dark:text-orange-300'
                      : 'text-[#C2410C] dark:text-orange-400 hover:bg-[#C2410C]/10'
                  }`
                }
              >
                <Shield className="w-3.5 h-3.5" />
                {t('nav.admin')}
              </NavLink>
            )}
          </nav>
        ) : (
          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-5 text-sm font-medium">
            <NavLink
              to="/courses"
              className={({ isActive }) =>
                `px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-300 font-semibold'
                    : 'text-foreground/80 hover:text-[#C2410C] dark:hover:text-orange-300'
                }`
              }
            >
              {t('nav.courses')}
            </NavLink>
          </nav>
        )}

        {/* Right Actions + Search */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <NavbarSearch className="hidden md:block w-44 lg:w-52" />

          <button
            type="button"
            onClick={toggleLanguage}
            title="Switch Language (English / हिंदी)"
            aria-label="Switch Language"
            className="hidden sm:flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-md border border-border hover:bg-muted text-foreground transition-colors whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#C2410C]" />
            <span>{i18n.language === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={t('nav.toggleTheme', 'Toggle Light / Dark mode')}
            aria-label={t('nav.toggleTheme', 'Toggle Light or Dark mode')}
            className="p-2 rounded-md border border-border hover:bg-muted text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
          >
            <Sun className="w-4 h-4 hidden dark:block text-amber-400" />
            <Moon className="w-4 h-4 block dark:hidden text-foreground/80" />
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="hidden sm:flex items-center gap-1.5 text-xs text-foreground/80 hover:text-[#C2410C]"
              >
                <UserIcon className="w-4 h-4" />
                <span className="truncate max-w-[110px]">{user.email?.split('@')[0]}</span>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await signOut();
                  navigate('/login');
                }}
                className="flex items-center gap-1 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('nav.logout')}</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/login"
                className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'whitespace-nowrap px-2.5 sm:px-3' })}
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/signup"
                className={buttonVariants({ variant: 'primary', size: 'sm', className: 'whitespace-nowrap px-2.5 sm:px-3' })}
              >
                {t('nav.signup')}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 space-y-3 shadow-lg">
          <NavbarSearch onNavigate={() => setMobileMenuOpen(false)} />
          {user ? (
            <>
              <nav aria-label="Mobile navigation" className="space-y-1">
                {mobileLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/dashboard' || item.to === '/admin'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-[#C2410C]/10 text-[#C2410C] font-semibold'
                          : 'text-foreground/80 hover:bg-muted'
                      )
                    }
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </nav>

              {(role === 'admin' || role === 'trainer') && (
                <Link
                  to={mode === 'admin' ? '/dashboard' : '/admin'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-secondary/40 text-xs font-semibold text-[#C2410C]"
                >
                  <Shield className="w-4 h-4" />
                  <span>{mode === 'admin' ? 'Switch to Learner View' : 'Open Admin Studio'}</span>
                </Link>
              )}
            </>
          ) : (
            <nav aria-label="Mobile public navigation" className="space-y-1">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted"
              >
                {t('nav.home', 'Home')}
              </Link>
              <Link
                to="/courses"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted"
              >
                {t('nav.courses')}
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#C2410C] hover:bg-muted"
              >
                {t('nav.signup')}
              </Link>
            </nav>
          )}

          <div className="pt-2 border-t border-border flex items-center justify-between">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md border border-border hover:bg-muted text-foreground"
            >
              <Globe className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
              <span>{i18n.language === 'en' ? t('nav.switchToHi', 'Switch to हिन्दी') : t('nav.switchToEn', 'Switch to English')}</span>
            </button>
            {user && (
              <span className="text-xs text-muted-foreground truncate max-w-[160px]">{user.email}</span>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
