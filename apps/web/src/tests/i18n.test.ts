import { describe, it, expect } from 'vitest';
import en from '../i18n/en.json';
import hi from '../i18n/hi.json';

function flattenKeys(obj: Record<string, any>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

function getValueByPath(obj: Record<string, any>, path: string): unknown {
  return path.split('.').reduce<any>((acc, part) => (acc ? acc[part] : undefined), obj);
}

describe('Internationalization Translation Dictionaries', () => {
  it('contains matched translation keys between English and Hindi', () => {
    expect(en.nav.dashboard).toBe('Dashboard');
    expect(hi.nav.dashboard).toBe('डैशबोर्ड');

    expect(en.nav.skillGaps).toBe('Skill Gaps');
    expect(hi.nav.skillGaps).toBe('कौशल अंतराल');

    expect(en.nav.learningPath).toBe('Roadmap');
    expect(hi.nav.learningPath).toBe('रोडमैप');

    expect(en.nav.searchPlaceholder).toBeDefined();
    expect(hi.nav.searchPlaceholder).toBeDefined();

    expect(en.nav.assessments).toBe('Assessments');
    expect(hi.nav.assessments).toBe('कौशल मूल्यांकन');

    expect(en.landing.title).toBeDefined();
    expect(hi.landing.title).toBeDefined();

    expect(en.quiz.title).toBe('AI Quiz Generator');
    expect(hi.quiz.title).toBe('AI क्विज़ जनरेटर');
  });

  it('provides a non-empty Hindi translation for every English dictionary key', () => {
    const enKeys = flattenKeys(en);
    expect(enKeys.length).toBeGreaterThan(50);

    for (const key of enKeys) {
      const hiValue = getValueByPath(hi, key);
      expect(typeof hiValue, `Missing or invalid Hindi key: ${key}`).toBe('string');
      expect((hiValue as string).trim().length, `Empty Hindi key: ${key}`).toBeGreaterThan(0);
    }
  });
});
