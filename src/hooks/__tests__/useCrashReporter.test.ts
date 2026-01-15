import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCrashReporter } from '../useCrashReporter';
import { clearCrashReports, getCrashReports } from '@/utils/crashReporter';

describe('useCrashReporter', () => {
  beforeEach(() => {
    clearCrashReports();
  });

  afterEach(() => {
    clearCrashReports();
  });

  describe('reportError', () => {
    it('stores crash report in localStorage when called', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('Hook test error'));
      });

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.message).toBe('Hook test error');
    });

    it('stores error with errorInfo when provided', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('With info'), {
          componentStack: '\n    at TestComponent',
        });
      });

      const reports = getCrashReports();
      expect(reports[0]?.componentStack).toBe('\n    at TestComponent');
    });

    it('stores error with boundaryId when provided', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('With boundary'), undefined, 'test-boundary');
      });

      const reports = getCrashReports();
      expect(reports[0]?.boundaryId).toBe('test-boundary');
    });

    it('stores multiple errors', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('Error 1'));
        result.current.reportError(new Error('Error 2'));
        result.current.reportError(new Error('Error 3'));
      });

      const reports = getCrashReports();
      expect(reports).toHaveLength(3);
    });
  });

  describe('getCrashReports', () => {
    it('returns all stored crash reports', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('First'));
        result.current.reportError(new Error('Second'));
      });

      const reports = result.current.getCrashReports();
      expect(reports).toHaveLength(2);
      expect(reports[0]?.message).toBe('First');
      expect(reports[1]?.message).toBe('Second');
    });

    it('returns empty array when no reports exist', () => {
      const { result } = renderHook(() => useCrashReporter());

      const reports = result.current.getCrashReports();
      expect(reports).toEqual([]);
    });
  });

  describe('clearCrashReports', () => {
    it('removes all crash reports', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('To clear 1'));
        result.current.reportError(new Error('To clear 2'));
      });

      expect(result.current.getCrashReports()).toHaveLength(2);

      act(() => {
        result.current.clearCrashReports();
      });

      expect(result.current.getCrashReports()).toHaveLength(0);
    });

    it('localStorage is empty after clearing', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('Test'));
        result.current.clearCrashReports();
      });

      expect(localStorage.getItem('taskflow_crash_reports')).toBeNull();
    });
  });

  describe('function stability', () => {
    it('reportError is stable across rerenders', () => {
      const { result, rerender } = renderHook(() => useCrashReporter());

      const firstReportError = result.current.reportError;

      rerender();

      expect(result.current.reportError).toBe(firstReportError);
    });

    it('getCrashReports is stable across rerenders', () => {
      const { result, rerender } = renderHook(() => useCrashReporter());

      const firstGetCrashReports = result.current.getCrashReports;

      rerender();

      expect(result.current.getCrashReports).toBe(firstGetCrashReports);
    });

    it('clearCrashReports is stable across rerenders', () => {
      const { result, rerender } = renderHook(() => useCrashReporter());

      const firstClearCrashReports = result.current.clearCrashReports;

      rerender();

      expect(result.current.clearCrashReports).toBe(firstClearCrashReports);
    });
  });

  describe('integration with storage limit', () => {
    it('respects MAX_CRASH_REPORTS limit (10)', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        // Add 15 errors
        for (let i = 1; i <= 15; i++) {
          result.current.reportError(new Error(`Error ${String(i)}`));
        }
      });

      const reports = result.current.getCrashReports();

      // Should only keep 10
      expect(reports).toHaveLength(10);

      // Should keep the most recent (FIFO)
      expect(reports[0]?.message).toBe('Error 6');
      expect(reports[9]?.message).toBe('Error 15');
    });
  });

  describe('return type', () => {
    it('returns object with expected properties', () => {
      const { result } = renderHook(() => useCrashReporter());

      expect(result.current).toHaveProperty('reportError');
      expect(result.current).toHaveProperty('getCrashReports');
      expect(result.current).toHaveProperty('clearCrashReports');

      expect(typeof result.current.reportError).toBe('function');
      expect(typeof result.current.getCrashReports).toBe('function');
      expect(typeof result.current.clearCrashReports).toBe('function');
    });
  });
});
