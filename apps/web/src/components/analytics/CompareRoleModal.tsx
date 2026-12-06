import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { SkillGapAnalysisResult } from '@skill-setu/shared';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ArrowRight, AlertCircle, RefreshCw, GitCompare, CheckCircle2 } from 'lucide-react';

interface RoleOption {
  id: string;
  code: string;
  title: string;
  industryDemand: string;
}

interface CompareRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoleId?: string;
  currentRoleTitle?: string;
  onRoleSwitched?: () => void;
}

export interface MergedSkillDiff {
  skillId: string;
  skillName: string;
  domainName: string;
  currentLevel: number;
  currentReq: number | null;
  currentGap: number;
  compareReq: number | null;
  compareGap: number;
  statusLabel: string;
}

export function computeRoleComparisonDiff(
  baseAnalysis: SkillGapAnalysisResult | null,
  compareAnalysis: SkillGapAnalysisResult | null
): { readinessDiff: number; mergedSkills: MergedSkillDiff[] } {
  if (!baseAnalysis || !compareAnalysis) {
    return { readinessDiff: 0, mergedSkills: [] };
  }

  const skillMap = new Map<string, MergedSkillDiff>();

  for (const g of baseAnalysis.gaps) {
    skillMap.set(g.skillId, {
      skillId: g.skillId,
      skillName: g.skillName,
      domainName: g.domainName,
      currentLevel: g.currentLevel,
      currentReq: g.requiredLevel,
      currentGap: g.gap,
      compareReq: null,
      compareGap: 0,
      statusLabel: 'Current role only'
    });
  }
  for (const st of baseAnalysis.strengths) {
    skillMap.set(st.skillId, {
      skillId: st.skillId,
      skillName: st.skillName,
      domainName: '',
      currentLevel: st.level,
      currentReq: st.level,
      currentGap: 0,
      compareReq: null,
      compareGap: 0,
      statusLabel: 'Current role only'
    });
  }

  for (const g of compareAnalysis.gaps) {
    const existing = skillMap.get(g.skillId);
    if (existing) {
      existing.compareReq = g.requiredLevel;
      existing.compareGap = g.gap;
      existing.domainName = existing.domainName || g.domainName;
      const delta = Number((g.gap - existing.currentGap).toFixed(2));
      existing.statusLabel =
        delta > 0 ? `+${delta} larger gap` : delta < 0 ? `${delta} smaller gap` : 'Same gap';
    } else {
      skillMap.set(g.skillId, {
        skillId: g.skillId,
        skillName: g.skillName,
        domainName: g.domainName,
        currentLevel: g.currentLevel,
        currentReq: null,
        currentGap: 0,
        compareReq: g.requiredLevel,
        compareGap: g.gap,
        statusLabel: 'New skill gap'
      });
    }
  }

  for (const st of compareAnalysis.strengths) {
    const existing = skillMap.get(st.skillId);
    if (existing) {
      existing.compareReq = existing.compareReq ?? st.level;
      existing.compareGap = 0;
      existing.statusLabel = existing.currentGap > 0 ? 'Met in target' : 'Met in both';
    } else {
      skillMap.set(st.skillId, {
        skillId: st.skillId,
        skillName: st.skillName,
        domainName: '',
        currentLevel: st.level,
        currentReq: null,
        currentGap: 0,
        compareReq: st.level,
        compareGap: 0,
        statusLabel: 'Met'
      });
    }
  }

  const mergedSkills = Array.from(skillMap.values()).sort(
    (a, b) => Math.max(b.compareGap, b.currentGap) - Math.max(a.compareGap, a.currentGap)
  );
  const readinessDiff = compareAnalysis.overallReadinessScore - baseAnalysis.overallReadinessScore;

  return { readinessDiff, mergedSkills };
}

export function CompareRoleModal({
  isOpen,
  onClose,
  currentRoleId,
  currentRoleTitle,
  onRoleSwitched
}: CompareRoleModalProps) {
  const { refreshProfile } = useAuth();
  const { t } = useTranslation();
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [baseAnalysis, setBaseAnalysis] = useState<SkillGapAnalysisResult | null>(null);
  const [compareAnalysis, setCompareAnalysis] = useState<SkillGapAnalysisResult | null>(null);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isLoadingCompare, setIsLoadingCompare] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchSuccess, setSwitchSuccess] = useState<string | null>(null);

  const loadRolesAndBase = useCallback(async () => {
    setIsLoadingRoles(true);
    setError(null);
    setSwitchSuccess(null);
    try {
      const [rolesRes, baseRes] = await Promise.all([
        apiClient<RoleOption[]>('/competency/roles'),
        apiClient<SkillGapAnalysisResult>(
          currentRoleId ? `/gap-analysis?roleId=${encodeURIComponent(currentRoleId)}` : '/gap-analysis'
        )
      ]);
      const loadedRoles = rolesRes || [];
      setRoles(loadedRoles);
      setBaseAnalysis(baseRes);

      const activeId = currentRoleId || baseRes?.targetRoleId;
      const defaultCompare = loadedRoles.find((r) => r.id !== activeId) || loadedRoles[0];
      if (defaultCompare) {
        setSelectedRoleId(defaultCompare.id);
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load roles for comparison.');
    } finally {
      setIsLoadingRoles(false);
    }
  }, [currentRoleId]);

  useEffect(() => {
    if (!isOpen) return;
    Promise.resolve().then(() => loadRolesAndBase());
  }, [isOpen, loadRolesAndBase]);

  useEffect(() => {
    if (!isOpen || !selectedRoleId) return;
    let cancelled = false;

    const runCompare = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setIsLoadingCompare(true);
      setError(null);
      try {
        const res = await apiClient<SkillGapAnalysisResult>(
          `/gap-analysis?roleId=${encodeURIComponent(selectedRoleId)}`
        );
        if (!cancelled) setCompareAnalysis(res);
      } catch (err: any) {
        if (!cancelled) setError(err.message || 'Could not compute comparison analysis.');
      } finally {
        if (!cancelled) setIsLoadingCompare(false);
      }
    };

    void runCompare();

    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedRoleId]);

  const handleSwitchTargetRole = async () => {
    if (!selectedRoleId) return;
    setIsSwitching(true);
    setError(null);
    try {
      await apiClient('/profile', {
        method: 'PUT',
        body: JSON.stringify({ targetRoleId: selectedRoleId })
      });
      await refreshProfile();
      setSwitchSuccess(`Target role updated to ${compareAnalysis?.targetRoleTitle || 'selected role'}.`);
      onRoleSwitched?.();
    } catch (err: any) {
      setError(err.message || 'Could not switch target role.');
    } finally {
      setIsSwitching(false);
    }
  };

  const { readinessDiff, mergedSkills } = computeRoleComparisonDiff(baseAnalysis, compareAnalysis);

  const activeTitle = baseAnalysis?.targetRoleTitle || currentRoleTitle || 'Current Role';
  const isSameRole = Boolean(baseAnalysis && compareAnalysis && baseAnalysis.targetRoleId === compareAnalysis.targetRoleId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('compareRole.modalTitle', 'Compare Career Role Readiness')}
      className="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Role Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-secondary/50 border border-border">
          <div className="text-xs">
            <span className="text-muted-foreground">{t('compareRole.currentTarget', 'Current Target Role')}:</span>
            <div className="font-semibold text-foreground text-sm mt-0.5">{activeTitle}</div>
          </div>

          <div className="flex-1 max-w-xs">
            <label htmlFor="compare-role-select" className="block text-[11px] font-semibold text-muted-foreground mb-1">
              {t('compareRole.compareAgainst', 'Compare Against Role')}
            </label>
            <select
              id="compare-role-select"
              value={selectedRoleId}
              onChange={(e) => {
                setSwitchSuccess(null);
                setSelectedRoleId(e.target.value);
              }}
              disabled={isLoadingRoles}
              className="w-full bg-card rounded-lg px-3 py-2 text-xs font-medium border border-border focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.industryDemand} Demand)
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </span>
            <Button size="sm" variant="outline" onClick={loadRolesAndBase}>
              <RefreshCw className="w-3 h-3 mr-1" />
              Retry
            </Button>
          </div>
        )}

        {switchSuccess && (
          <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{switchSuccess}</span>
          </div>
        )}

        {isLoadingRoles || isLoadingCompare ? (
          <div className="space-y-3 animate-pulse">
            <div className="grid grid-cols-2 gap-4">
              <div className="h-24 rounded-xl bg-muted border border-border" />
              <div className="h-24 rounded-xl bg-muted border border-border" />
            </div>
            <div className="h-44 rounded-xl bg-muted border border-border" />
          </div>
        ) : baseAnalysis && compareAnalysis ? (
          <>
            {/* Score Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-border bg-background/60">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Current Role
                </div>
                <div className="font-serif font-bold text-base text-foreground mt-0.5">
                  {baseAnalysis.targetRoleTitle}
                </div>
                <div className="flex items-baseline gap-3 mt-2">
                  <span className="text-2xl font-serif font-bold text-foreground">
                    {baseAnalysis.overallReadinessScore}%
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {baseAnalysis.gaps.length} skill gaps • {baseAnalysis.strengths.length} mastered
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#C2410C]/40 bg-[#C2410C]/5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C]">
                    Compared Role
                  </span>
                  {!isSameRole && (
                    <Badge variant={readinessDiff >= 0 ? 'success' : 'high'}>
                      {readinessDiff >= 0 ? `+${readinessDiff}%` : `${readinessDiff}%`} readiness
                    </Badge>
                  )}
                </div>
                <div className="font-serif font-bold text-base text-foreground mt-0.5">
                  {compareAnalysis.targetRoleTitle}
                </div>
                <div className="flex items-baseline gap-3 mt-2">
                  <span className="text-2xl font-serif font-bold text-[#C2410C]">
                    {compareAnalysis.overallReadinessScore}%
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {compareAnalysis.gaps.length} skill gaps • {compareAnalysis.strengths.length} mastered
                  </span>
                </div>
              </div>
            </div>

            {/* Skill-by-Skill Difference Table */}
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-secondary/60 border-b border-border flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <GitCompare className="w-3.5 h-3.5 text-[#C2410C]" />
                  Skill-by-Skill Gap Difference
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {mergedSkills.length} competencies evaluated
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-border text-xs">
                {mergedSkills.map((item) => (
                  <div
                    key={item.skillId}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/assessments?skillId=${item.skillId}`}
                        onClick={onClose}
                        className="font-semibold text-foreground hover:text-[#C2410C] hover:underline"
                      >
                        {item.skillName}
                      </Link>
                      <div className="text-[11px] text-muted-foreground">
                        Your Level: {item.currentLevel}/5
                        {item.currentReq !== null ? ` • Current Req: ${item.currentReq}/5` : ''}
                        {item.compareReq !== null ? ` • Compared Req: ${item.compareReq}/5` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[11px] text-muted-foreground">
                        Gap: {item.currentReq !== null ? `-${item.currentGap}` : '—'} →{' '}
                        <strong className="text-foreground">
                          {item.compareReq !== null ? `-${item.compareGap}` : 'N/A'}
                        </strong>
                      </span>
                      <Badge
                        variant={
                          item.compareGap > item.currentGap
                            ? 'critical'
                            : item.compareGap === 0
                              ? 'success'
                              : 'medium'
                        }
                        className="text-[10px]"
                      >
                        {item.statusLabel}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-border">
              <Link
                to={`/skill-gaps?roleId=${encodeURIComponent(compareAnalysis.targetRoleId)}`}
                onClick={onClose}
                className="text-xs font-semibold text-[#C2410C] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Full Skill Gaps for {compareAnalysis.targetRoleTitle}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <div className="flex items-center gap-2">
                {!isSameRole && (
                  <Button
                    size="sm"
                    onClick={handleSwitchTargetRole}
                    isLoading={isSwitching}
                  >
                    Switch Target Role
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
