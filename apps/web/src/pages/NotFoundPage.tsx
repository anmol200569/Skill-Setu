import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/ui/Button';
import { Compass, ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#C2410C]/10 text-[#C2410C] flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">404 — Page Not Found</p>
          <h1 className="text-2xl font-serif font-bold text-foreground">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The link you followed may be outdated or moved. Return to your workspace or explore the course catalogue.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={user ? '/dashboard' : '/'}>
              <Button className="w-full sm:w-auto">
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                {user ? 'Go to Dashboard' : 'Back to Home'}
              </Button>
            </Link>
            <Link to="/courses">
              <Button variant="outline" className="w-full sm:w-auto">
                Browse Courses
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
