import React from 'react';
import { describe, it, expect } from 'vitest';
import { filterMatchingSkills, type SkillSearchItem } from '../components/layout/NavbarSearch';
import { computeRoleComparisonDiff } from '../components/analytics/CompareRoleModal';
import { App } from '../App';
import type { SkillGapAnalysisResult } from '@skill-setu/shared';

function collectRouteElements(
  node: React.ReactNode,
  out: Array<{ path?: string; element?: React.ReactElement }> = []
) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as {
      path?: string;
      element?: React.ReactElement;
      children?: React.ReactNode;
    };
    if (props.path !== undefined || props.element !== undefined) {
      out.push({ path: props.path, element: props.element });
    }
    if (props.children) {
      collectRouteElements(props.children, out);
    }
  });
  return out;
}

describe('Task 1 Parity Features', () => {
  describe('NavbarSearch result filtering', () => {
    const sampleSkills: SkillSearchItem[] = [
      {
        id: 'sk-1',
        code: 'ts-js',
        name: 'TypeScript & JavaScript',
        description: 'Typed frontend and backend web development',
        domain: { name: 'Programming & Software Development' }
      },
      {
        id: 'sk-2',
        code: 'adv-sql',
        name: 'Advanced SQL & Query Optimization',
        description: 'Window functions, CTEs, and indexing',
        domain: { name: 'Data & Analytics' }
      },
      {
        id: 'sk-3',
        code: 'rag-llm',
        name: 'Generative AI & RAG Pipelines',
        description: 'Vector databases and retrieval-augmented generation',
        domain: { name: 'AI & Machine Learning' }
      },
      {
        id: 'sk-4',
        code: 'sys-design',
        name: 'System Design & Scalability',
        description: 'Distributed architecture and caching',
        domain: { name: 'Programming & Software Development' }
      },
      {
        id: 'sk-5',
        code: 'react',
        name: 'React & Modern Frontend',
        description: 'Component architecture and hooks',
        domain: { name: 'Programming & Software Development' }
      }
    ];

    it('matches skills case-insensitively across name, code, description, and domain', () => {
      expect(filterMatchingSkills(sampleSkills, 'sql').map((s) => s.id)).toEqual(['sk-2']);
      expect(filterMatchingSkills(sampleSkills, 'rag-llm').map((s) => s.id)).toEqual(['sk-3']);
      expect(filterMatchingSkills(sampleSkills, 'distributed').map((s) => s.id)).toEqual(['sk-4']);
      expect(filterMatchingSkills(sampleSkills, 'programming').map((s) => s.id)).toEqual([
        'sk-1',
        'sk-4',
        'sk-5'
      ]);
    });

    it('enforces result limit and handles blank queries safely', () => {
      expect(filterMatchingSkills(sampleSkills, '   ')).toEqual([]);
      expect(filterMatchingSkills(sampleSkills, 'programming', 2)).toHaveLength(2);
    });
  });

  describe('CompareRoleModal gap-delta calculation', () => {
    const baseRole: SkillGapAnalysisResult = {
      userId: 'user-1',
      targetRoleId: 'role-fs',
      targetRoleTitle: 'Full-Stack Developer',
      overallReadinessScore: 70,
      gaps: [
        {
          skillId: 'sk-sys',
          skillName: 'System Design',
          domainName: 'Architecture',
          requiredLevel: 3,
          currentLevel: 2,
          gap: 1,
          priority: 'high',
          priorityScore: 3,
          weight: 1
        },
        {
          skillId: 'sk-react',
          skillName: 'React',
          domainName: 'Frontend',
          requiredLevel: 4,
          currentLevel: 2,
          gap: 2,
          priority: 'critical',
          priorityScore: 6,
          weight: 1.5
        }
      ],
      strengths: [{ skillId: 'sk-sql', skillName: 'SQL', level: 4 }],
      aiSummaryExplanation: '',
      analyzedAt: '2026-12-06T00:00:00.000Z'
    };

    const comparedRole: SkillGapAnalysisResult = {
      userId: 'user-1',
      targetRoleId: 'role-arch',
      targetRoleTitle: 'Cloud Solutions Architect',
      overallReadinessScore: 55,
      gaps: [
        {
          skillId: 'sk-sys',
          skillName: 'System Design',
          domainName: 'Architecture',
          requiredLevel: 5,
          currentLevel: 2,
          gap: 3,
          priority: 'critical',
          priorityScore: 9,
          weight: 1.5
        },
        {
          skillId: 'sk-k8s',
          skillName: 'Kubernetes',
          domainName: 'Cloud & DevOps',
          requiredLevel: 4,
          currentLevel: 1,
          gap: 3,
          priority: 'critical',
          priorityScore: 9,
          weight: 1.5
        }
      ],
      strengths: [
        { skillId: 'sk-react', skillName: 'React', level: 2 },
        { skillId: 'sk-sql', skillName: 'SQL', level: 4 }
      ],
      aiSummaryExplanation: '',
      analyzedAt: '2026-12-06T00:00:00.000Z'
    };

    it('computes readiness delta and per-skill gap status labels accurately', () => {
      const { readinessDiff, mergedSkills } = computeRoleComparisonDiff(baseRole, comparedRole);

      expect(readinessDiff).toBe(-15);
      const byId = new Map(mergedSkills.map((m) => [m.skillId, m]));

      expect(byId.get('sk-sys')?.statusLabel).toBe('+2 larger gap');
      expect(byId.get('sk-sys')?.compareGap).toBe(3);

      expect(byId.get('sk-k8s')?.statusLabel).toBe('New skill gap');
      expect(byId.get('sk-k8s')?.currentReq).toBeNull();
      expect(byId.get('sk-k8s')?.compareGap).toBe(3);

      expect(byId.get('sk-react')?.statusLabel).toBe('Met in target');
      expect(byId.get('sk-react')?.compareGap).toBe(0);

      expect(byId.get('sk-sql')?.statusLabel).toBe('Met in both');
      expect(mergedSkills[0].compareGap).toBe(3);
    });
  });

  describe('/roadmap alias route', () => {
    it('mounts /roadmap and /learning-path to the exact same LearningPathPage component', () => {
      const tree = App();
      const routes = collectRouteElements(tree);

      const roadmapRoute = routes.find((r) => r.path === '/roadmap');
      const learningPathRoute = routes.find((r) => r.path === '/learning-path');
      const skillGapsRoute = routes.find((r) => r.path === '/skill-gaps');
      const searchRoute = routes.find((r) => r.path === '/search');

      expect(roadmapRoute?.element).toBeDefined();
      expect(learningPathRoute?.element).toBeDefined();
      expect(roadmapRoute?.element?.type).toBe(learningPathRoute?.element?.type);
      expect(skillGapsRoute?.element).toBeDefined();
      expect(searchRoute?.element).toBeDefined();
    });
  });
});
