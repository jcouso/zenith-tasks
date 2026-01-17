// src/utils/__tests__/projectUtils.test.ts

import { describe, it, expect } from 'vitest';
import {
  normalizeProjectKey,
  getProjectDisplayLabel,
  compareProjectKeys,
  isUnassignedProject,
  UNASSIGNED_PROJECT_KEY,
  UNASSIGNED_DISPLAY_LABEL,
} from '../projectUtils';

describe('projectUtils', () => {
  describe('normalizeProjectKey', () => {
    it('returns UNASSIGNED_PROJECT_KEY for null', () => {
      expect(normalizeProjectKey(null)).toBe(UNASSIGNED_PROJECT_KEY);
    });

    it('returns UNASSIGNED_PROJECT_KEY for undefined', () => {
      expect(normalizeProjectKey(undefined)).toBe(UNASSIGNED_PROJECT_KEY);
    });

    it('returns UNASSIGNED_PROJECT_KEY for empty string', () => {
      expect(normalizeProjectKey('')).toBe(UNASSIGNED_PROJECT_KEY);
    });

    it('returns UNASSIGNED_PROJECT_KEY for whitespace-only string', () => {
      expect(normalizeProjectKey('   ')).toBe(UNASSIGNED_PROJECT_KEY);
      expect(normalizeProjectKey('\t')).toBe(UNASSIGNED_PROJECT_KEY);
      expect(normalizeProjectKey('\n')).toBe(UNASSIGNED_PROJECT_KEY);
    });

    it('returns trimmed lowercase string for valid project', () => {
      expect(normalizeProjectKey('MyProject')).toBe('myproject');
      expect(normalizeProjectKey('  MyProject  ')).toBe('myproject');
      expect(normalizeProjectKey('PROJECT')).toBe('project');
    });

    it('preserves dashes and underscores', () => {
      expect(normalizeProjectKey('my-project')).toBe('my-project');
      expect(normalizeProjectKey('my_project')).toBe('my_project');
    });

    it('normalizes case consistently', () => {
      expect(normalizeProjectKey('MyProject')).toBe(normalizeProjectKey('myproject'));
      expect(normalizeProjectKey('MYPROJECT')).toBe(normalizeProjectKey('MyProject'));
    });
  });

  describe('getProjectDisplayLabel', () => {
    it('returns UNASSIGNED_DISPLAY_LABEL for null', () => {
      expect(getProjectDisplayLabel(null)).toBe(UNASSIGNED_DISPLAY_LABEL);
    });

    it('returns UNASSIGNED_DISPLAY_LABEL for undefined', () => {
      expect(getProjectDisplayLabel(undefined)).toBe(UNASSIGNED_DISPLAY_LABEL);
    });

    it('returns UNASSIGNED_DISPLAY_LABEL for empty string', () => {
      expect(getProjectDisplayLabel('')).toBe(UNASSIGNED_DISPLAY_LABEL);
    });

    it('returns UNASSIGNED_DISPLAY_LABEL for whitespace-only string', () => {
      expect(getProjectDisplayLabel('   ')).toBe(UNASSIGNED_DISPLAY_LABEL);
    });

    it('returns trimmed string preserving case', () => {
      expect(getProjectDisplayLabel('MyProject')).toBe('MyProject');
      expect(getProjectDisplayLabel('  MyProject  ')).toBe('MyProject');
      expect(getProjectDisplayLabel('PROJECT')).toBe('PROJECT');
    });

    it('does not match UNASSIGNED_DISPLAY_LABEL constant value', () => {
      // This verifies display label is "No Project"
      expect(UNASSIGNED_DISPLAY_LABEL).toBe('No Project');
    });
  });

  describe('compareProjectKeys', () => {
    it('sorts UNASSIGNED_PROJECT_KEY last when compared with any other key', () => {
      expect(compareProjectKeys(UNASSIGNED_PROJECT_KEY, 'alpha')).toBeGreaterThan(0);
      expect(compareProjectKeys('alpha', UNASSIGNED_PROJECT_KEY)).toBeLessThan(0);
    });

    it('returns 0 when comparing UNASSIGNED_PROJECT_KEY with itself', () => {
      expect(compareProjectKeys(UNASSIGNED_PROJECT_KEY, UNASSIGNED_PROJECT_KEY)).toBe(0);
    });

    it('sorts regular keys alphabetically (case-insensitive)', () => {
      expect(compareProjectKeys('alpha', 'beta')).toBeLessThan(0);
      expect(compareProjectKeys('beta', 'alpha')).toBeGreaterThan(0);
      expect(compareProjectKeys('alpha', 'alpha')).toBe(0);
    });

    it('treats case-insensitively for sorting', () => {
      // 'Alpha' and 'alpha' should be equal for sorting purposes
      expect(compareProjectKeys('alpha', 'Alpha')).toBe(0);
      expect(compareProjectKeys('BETA', 'beta')).toBe(0);
    });

    it('handles numeric and special character keys', () => {
      // Numbers typically sort before letters
      expect(compareProjectKeys('123', 'abc')).toBeLessThan(0);
    });
  });

  describe('isUnassignedProject', () => {
    it('returns true for UNASSIGNED_PROJECT_KEY', () => {
      expect(isUnassignedProject(UNASSIGNED_PROJECT_KEY)).toBe(true);
    });

    it('returns false for any other key', () => {
      expect(isUnassignedProject('myproject')).toBe(false);
      expect(isUnassignedProject('')).toBe(false);
      expect(isUnassignedProject('No Project')).toBe(false); // Not the sentinel value
    });
  });

  describe('UNASSIGNED_PROJECT_KEY', () => {
    it('is a non-empty string that cannot be a real project name', () => {
      expect(UNASSIGNED_PROJECT_KEY).toBe('__UNASSIGNED__');
      // Verify it starts with underscore (unlikely to be user input)
      expect(UNASSIGNED_PROJECT_KEY.startsWith('_')).toBe(true);
    });
  });

  describe('real-world scenarios', () => {
    it('correctly differentiates a project named "No Project" from unassigned', () => {
      // A real project with the literal name "No Project" should NOT be treated as unassigned
      const realProjectKey = normalizeProjectKey('No Project');
      const unassignedKey = normalizeProjectKey(null);

      expect(realProjectKey).not.toBe(unassignedKey);
      expect(realProjectKey).toBe('no project'); // lowercase normalized
      expect(unassignedKey).toBe(UNASSIGNED_PROJECT_KEY);
    });

    it('handles mixed whitespace in project names', () => {
      expect(normalizeProjectKey('  My Project  ')).toBe('my project');
      expect(getProjectDisplayLabel('  My Project  ')).toBe('My Project');
    });

    it('sorts a mixed array correctly', () => {
      const keys = ['zebra', UNASSIGNED_PROJECT_KEY, 'alpha', 'Beta'];
      const sorted = [...keys].sort(compareProjectKeys);

      expect(sorted).toEqual(['alpha', 'Beta', 'zebra', UNASSIGNED_PROJECT_KEY]);
    });
  });
});
