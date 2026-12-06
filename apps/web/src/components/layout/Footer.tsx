import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function Footer() {
  const { user } = useAuth();

  return (
    <footer className="mt-auto border-t border-border bg-card py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-muted-foreground">
        <div className="space-y-1.5">
          <Link to="/" className="inline-flex items-center gap-2 text-foreground hover:opacity-90">
            <img src="/logo.svg" alt="Skill Setu" className="w-5 h-5 rounded" />
            <span className="font-serif font-bold text-sm">Skill Setu</span>
          </Link>
          <p className="text-xs text-muted-foreground">
            Diagnostic skill-gap analysis, curated courses, and AI study quizzes.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 font-medium">
          <Link to="/" className="hover:text-[#C2410C] transition-colors">
            Home
          </Link>
          <Link to="/courses" className="hover:text-[#C2410C] transition-colors">
            Course Catalogue
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className="hover:text-[#C2410C] transition-colors">
                Dashboard
              </Link>
              <Link to="/skill-gaps" className="hover:text-[#C2410C] transition-colors">
                Skill Gaps
              </Link>
              <Link to="/roadmap" className="hover:text-[#C2410C] transition-colors">
                Roadmap
              </Link>
              <Link to="/assessments" className="hover:text-[#C2410C] transition-colors">
                Assessments
              </Link>
              <Link to="/quizzes" className="hover:text-[#C2410C] transition-colors">
                AI Quizzes
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-[#C2410C] transition-colors">
                Log In
              </Link>
              <Link to="/signup" className="hover:text-[#C2410C] transition-colors">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
