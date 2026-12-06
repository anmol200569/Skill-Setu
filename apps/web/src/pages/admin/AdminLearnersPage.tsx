import React, { useEffect, useState, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Users, Search, AlertCircle, RefreshCw } from 'lucide-react';

interface LearnerCohortRow {
  id: string;
  email: string;
  fullName: string | null;
  isOnboarded: boolean;
  currentStatus: string | null;
  targetRoleTitle: string | null;
  readinessScore: number | null;
  assessmentsCount: number;
  quizzesCount: number;
  enrollmentsCount: number;
  joinedAt: string;
}

export function AdminLearnersPage() {
  const [learners, setLearners] = useState<LearnerCohortRow[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLearners = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const data = await apiClient<LearnerCohortRow[]>('/analytics/admin/learners');
      setLearners(data || []);
    } catch (err: any) {
      setError(err.message || 'Could not load learner cohorts.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadLearners(false));
  }, [loadLearners]);

  const filtered = learners.filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (l.fullName || '').toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      (l.targetRoleTitle || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
          Cohort Directory
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          Learner Cohorts &amp; Readiness
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor learner onboarding status, target roles, assessments, and readiness scores.
        </p>
      </div>

      <div className="bg-card p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or target role..."
            aria-label="Filter learners"
            className="w-full bg-secondary rounded-lg pl-9 pr-3 py-2 text-xs border border-border focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
          />
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          Total Learners: {learners.length}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">Unable to Load Learners</h3>
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button size="sm" variant="outline" onClick={() => loadLearners(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-2">
            <Users className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">
              {learners.length === 0 ? 'No learners registered yet' : 'No matching learners'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {learners.length === 0
                ? 'Learners will appear here as soon as they create accounts and begin onboarding.'
                : 'Try adjusting your search query.'}
            </p>
            {search.trim() && (
              <div className="pt-2">
                <Button size="sm" variant="outline" onClick={() => setSearch('')}>
                  Clear Search
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-x-auto shadow-card">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-secondary/70 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5">Learner</th>
                <th className="p-3.5">Target Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Readiness</th>
                <th className="p-3.5">Diagnostics</th>
                <th className="p-3.5">Quizzes</th>
                <th className="p-3.5">Enrollments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((learner) => (
                <tr key={learner.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5">
                    <div className="font-semibold text-foreground">{learner.fullName || 'Unnamed Learner'}</div>
                    <div className="text-[11px] text-muted-foreground">{learner.email}</div>
                  </td>
                  <td className="p-3.5 text-foreground">
                    {learner.targetRoleTitle || <span className="text-muted-foreground">Not set</span>}
                  </td>
                  <td className="p-3.5">
                    <Badge variant={learner.isOnboarded ? 'success' : 'neutral'}>
                      {learner.isOnboarded ? 'Onboarded' : 'Pending'}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-semibold text-foreground">
                    {learner.readinessScore !== null ? `${learner.readinessScore}%` : '—'}
                  </td>
                  <td className="p-3.5">{learner.assessmentsCount}</td>
                  <td className="p-3.5">{learner.quizzesCount}</td>
                  <td className="p-3.5">{learner.enrollmentsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
