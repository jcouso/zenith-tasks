import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  reportCrash,
  getCrashReports,
  clearCrashReports,
  MAX_CRASH_REPORTS,
} from '../crashReporter';

describe('crashReporter', () => {
  beforeEach(() => {
    clearCrashReports();
  });

  afterEach(() => {
    clearCrashReports();
  });

  describe('reportCrash', () => {
    it('stores crash report in localStorage', () => {
      const error = new Error('Test error');
      reportCrash(error);

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.message).toBe('Test error');
    });

    it('stores crash report with error message', () => {
      const error = new Error('Specific error message');
      reportCrash(error);

      const reports = getCrashReports();
      expect(reports[0]).toHaveProperty('message', 'Specific error message');
    });

    it('stores crash report with stack trace', () => {
      const error = new Error('Error with stack');
      reportCrash(error);

      const reports = getCrashReports();
      expect(reports[0]).toHaveProperty('stack');
      expect(reports[0]?.stack).toContain('Error with stack');
    });

    it('stores crash report with unique ID', () => {
      const error1 = new Error('Error 1');
      const error2 = new Error('Error 2');

      reportCrash(error1);
      reportCrash(error2);

      const reports = getCrashReports();
      expect(reports[0]?.id).toBeDefined();
      expect(reports[1]?.id).toBeDefined();
      expect(reports[0]?.id).not.toBe(reports[1]?.id);
    });

    it('stores crash report with timestamp', () => {
      const beforeTime = new Date().toISOString();
      const error = new Error('Timed error');
      reportCrash(error);
      const afterTime = new Date().toISOString();

      const reports = getCrashReports();
      expect(reports[0]?.timestamp).toBeDefined();
      expect(reports[0]!.timestamp >= beforeTime).toBe(true);
      expect(reports[0]!.timestamp <= afterTime).toBe(true);
    });

    it('stores crash report with component stack when provided', () => {
      const error = new Error('Error with component stack');
      const errorInfo = { componentStack: '\n    at MyComponent\n    at App' };

      reportCrash(error, errorInfo);

      const reports = getCrashReports();
      expect(reports[0]?.componentStack).toBe('\n    at MyComponent\n    at App');
    });

    it('stores crash report with boundaryId when provided', () => {
      const error = new Error('Boundary error');
      reportCrash(error, undefined, 'my-boundary');

      const reports = getCrashReports();
      expect(reports[0]?.boundaryId).toBe('my-boundary');
    });

    it('stores crash report without boundaryId when not provided', () => {
      const error = new Error('No boundary error');
      reportCrash(error);

      const reports = getCrashReports();
      expect(reports[0]?.boundaryId).toBeUndefined();
    });

    it('limits stored reports to MAX_CRASH_REPORTS (FIFO)', () => {
      // Add more than MAX_CRASH_REPORTS
      for (let i = 1; i <= MAX_CRASH_REPORTS + 5; i++) {
        reportCrash(new Error(`Error ${String(i)}`));
      }

      const reports = getCrashReports();
      expect(reports).toHaveLength(MAX_CRASH_REPORTS);

      // Oldest should be removed (FIFO)
      expect(reports[0]?.message).toBe('Error 6');
      expect(reports[MAX_CRASH_REPORTS - 1]?.message).toBe(
        `Error ${String(MAX_CRASH_REPORTS + 5)}`
      );
    });

    it('MAX_CRASH_REPORTS constant is 10', () => {
      expect(MAX_CRASH_REPORTS).toBe(10);
    });

    it('handles localStorage being full gracefully', () => {
      // Mock localStorage.setItem to throw
      const originalSetItem = localStorage.setItem.bind(localStorage);
      localStorage.setItem = () => {
        throw new Error('QuotaExceededError');
      };

      // Should not throw
      expect(() => {
        reportCrash(new Error('Should not crash'));
      }).not.toThrow();

      localStorage.setItem = originalSetItem;
    });
  });

  describe('getCrashReports', () => {
    it('returns empty array when no reports exist', () => {
      const reports = getCrashReports();
      expect(reports).toEqual([]);
    });

    it('returns all stored crash reports', () => {
      reportCrash(new Error('Error 1'));
      reportCrash(new Error('Error 2'));
      reportCrash(new Error('Error 3'));

      const reports = getCrashReports();
      expect(reports).toHaveLength(3);
      expect(reports[0]?.message).toBe('Error 1');
      expect(reports[1]?.message).toBe('Error 2');
      expect(reports[2]?.message).toBe('Error 3');
    });

    it('returns reports in chronological order (oldest first)', () => {
      reportCrash(new Error('First'));
      reportCrash(new Error('Second'));
      reportCrash(new Error('Third'));

      const reports = getCrashReports();
      expect(reports[0]?.message).toBe('First');
      expect(reports[2]?.message).toBe('Third');
    });

    it('handles corrupted localStorage data', () => {
      localStorage.setItem('taskflow_crash_reports', 'not valid json');

      // Should return empty array and not throw
      const reports = getCrashReports();
      expect(reports).toEqual([]);
    });

    it('handles non-array localStorage data', () => {
      localStorage.setItem('taskflow_crash_reports', JSON.stringify({ notAnArray: true }));

      // Should return empty array and not throw
      const reports = getCrashReports();
      expect(reports).toEqual([]);
    });
  });

  describe('clearCrashReports', () => {
    it('removes all crash reports', () => {
      reportCrash(new Error('Error 1'));
      reportCrash(new Error('Error 2'));

      expect(getCrashReports()).toHaveLength(2);

      clearCrashReports();

      expect(getCrashReports()).toHaveLength(0);
    });

    it('localStorage is empty after clear', () => {
      reportCrash(new Error('To be cleared'));

      clearCrashReports();

      expect(localStorage.getItem('taskflow_crash_reports')).toBeNull();
    });

    it('does not throw when no reports exist', () => {
      expect(() => {
        clearCrashReports();
      }).not.toThrow();
    });

    it('can add new reports after clearing', () => {
      reportCrash(new Error('Before clear'));
      clearCrashReports();
      reportCrash(new Error('After clear'));

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.message).toBe('After clear');
    });
  });

  describe('localStorage unavailability', () => {
    it('gracefully handles localStorage being unavailable for reportCrash', () => {
      // Mock localStorage to throw
      const originalGetItem = localStorage.getItem.bind(localStorage);
      const originalSetItem = localStorage.setItem.bind(localStorage);

      localStorage.getItem = () => {
        throw new Error('localStorage unavailable');
      };
      localStorage.setItem = () => {
        throw new Error('localStorage unavailable');
      };

      // Should not throw
      expect(() => {
        reportCrash(new Error('Test'));
      }).not.toThrow();

      localStorage.getItem = originalGetItem;
      localStorage.setItem = originalSetItem;
    });

    it('gracefully handles localStorage being unavailable for getCrashReports', () => {
      const originalGetItem = localStorage.getItem.bind(localStorage);

      localStorage.getItem = () => {
        throw new Error('localStorage unavailable');
      };

      // Should return empty array and not throw
      const reports = getCrashReports();
      expect(reports).toEqual([]);

      localStorage.getItem = originalGetItem;
    });

    it('gracefully handles localStorage being unavailable for clearCrashReports', () => {
      const originalRemoveItem = localStorage.removeItem.bind(localStorage);

      localStorage.removeItem = () => {
        throw new Error('localStorage unavailable');
      };

      // Should not throw
      expect(() => {
        clearCrashReports();
      }).not.toThrow();

      localStorage.removeItem = originalRemoveItem;
    });
  });

  describe('report structure', () => {
    it('crash report has correct shape', () => {
      const error = new Error('Shape test');
      error.stack = 'Error: Shape test\n    at test.ts:1';

      reportCrash(error, { componentStack: '\n    at Component' }, 'test-boundary');

      const reports = getCrashReports();
      const report = reports[0]!;

      expect(report).toHaveProperty('id');
      expect(report).toHaveProperty('timestamp');
      expect(report).toHaveProperty('message', 'Shape test');
      expect(report).toHaveProperty('stack');
      expect(report).toHaveProperty('componentStack', '\n    at Component');
      expect(report).toHaveProperty('boundaryId', 'test-boundary');

      // Validate ID is UUID-like
      expect(report.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );

      // Validate timestamp is ISO format
      expect(new Date(report.timestamp).toISOString()).toBe(report.timestamp);
    });
  });
});
