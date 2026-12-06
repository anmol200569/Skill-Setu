import React from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LearnerLayout } from './LearnerLayout';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

/**
 * Renders the full LearnerLayout (Navbar + Sidebar + AI Mentor) when authenticated,
 * or a clean public Navbar + Footer shell for logged-out visitors exploring courses.
 */
export function PublicOrLearnerLayout() {
  const { user } = useAuth();

  if (user) {
    return <LearnerLayout />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
