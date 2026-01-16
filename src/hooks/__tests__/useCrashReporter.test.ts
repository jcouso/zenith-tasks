import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCrashReporter } from '../useCrashReporter';
import { clearCrashReports, getCrashReports, reportCrash } from '@/utils/crashReporter';

// Mock the reportCrash function so we can test exception safety
vi.mock('@/utils/crashReporter', async () => {
  const actual = await vi.importActual('@/utils/crashReporter');
  return {
    ...actual,
    reportCrash: vi.fn((actual as { reportCrash: () => void }).reportCrash),
  };
});

describe('useCrashReporter', () => {
  const originalConsoleError = console.error;

  beforeEach(() => {
    clearCrashReports();
    console.error = vi.fn();
  });

  afterEach(() => {
    clearCrashReports();
    console.error = originalConsoleError;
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

    it('stores error with errorInfo when provided via metadata', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('With info'), {
          errorInfo: { componentStack: '\n    at TestComponent' },
        });
      });

      const reports = getCrashReports();
      expect(reports[0]?.componentStack).toBe('\n    at TestComponent');
    });

    it('stores error with boundaryId when provided via metadata', () => {
      const { result } = renderHook(() => useCrashReporter());

      act(() => {
        result.current.reportError(new Error('With boundary'), { boundaryId: 'test-boundary' });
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

  describe('componentName parameter', () => {
    it('uses componentName as boundaryId when no boundaryId in metadata', () => {
      const { result } = renderHook(() => useCrashReporter('MyComponent'));

      act(() => {
        result.current.reportError(new Error('Component error'));
      });

      const reports = getCrashReports();
      expect(reports[0]?.boundaryId).toBe('MyComponent');
    });

    it('metadata boundaryId takes precedence over componentName', () => {
      const { result } = renderHook(() => useCrashReporter('MyComponent'));

      act(() => {
        result.current.reportError(new Error('Component error'), {
          boundaryId: 'explicit-boundary',
        });
      });

      const reports = getCrashReports();
      expect(reports[0]?.boundaryId).toBe('explicit-boundary');
    });

    it('logs component context to console in development', () => {
      const { result } = renderHook(() => useCrashReporter('TestComponent'));

      act(() => {
        result.current.reportError(new Error('Test error'), { action: 'click-handler' });
      });

      expect(console.error).toHaveBeenCalledWith(
        '[CrashReporter] Error reported:',
        expect.objectContaining({
          component: 'TestComponent',
          action: 'click-handler',
        })
      );
    });

    it('reportError callback changes when componentName changes', () => {
      const { result, rerender } = renderHook(({ name }) => useCrashReporter(name), {
        initialProps: { name: 'Component1' },
      });

      const firstReportError = result.current.reportError;

      rerender({ name: 'Component2' });

      expect(result.current.reportError).not.toBe(firstReportError);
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
    it('reportError is stable across rerenders when componentName is unchanged', () => {
      const { result, rerender } = renderHook(() => useCrashReporter('MyComponent'));

      const firstReportError = result.current.reportError;

      rerender();

      expect(result.current.reportError).toBe(firstReportError);
    });

    it('reportError is stable across rerenders when componentName is undefined', () => {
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

  describe('exception safety', () => {
    it('handles reportCrash throwing sync error without crashing', () => {
      const mockedReportCrash = vi.mocked(reportCrash);
      mockedReportCrash.mockImplementationOnce(() => {
        throw new Error('Sync crash reporter error');
      });

      const { result } = renderHook(() => useCrashReporter());

      // Should not throw
      expect(() => {
        act(() => {
          result.current.reportError(new Error('Test error'));
        });
      }).not.toThrow();
    });

    it('handles reportCrash returning rejecting promise without unhandled rejection', async () => {
      const mockedReportCrash = vi.mocked(reportCrash);
      mockedReportCrash.mockImplementationOnce(() => {
        // Simulate async reportCrash that rejects
        return Promise.reject(new Error('Async crash reporter error')) as never;
      });

      const { result } = renderHook(() => useCrashReporter());

      // Should not throw
      act(() => {
        result.current.reportError(new Error('Test error'));
      });

      // Wait a tick for the async rejection to be handled
      await new Promise<void>((resolve) => setTimeout(resolve, 0));

      // If we get here without unhandled rejection, the test passes
      expect(true).toBe(true);
    });

    it('logs source as manual in development mode', () => {
      const { result } = renderHook(() => useCrashReporter('TestComponent'));

      act(() => {
        result.current.reportError(new Error('Test error'), { action: 'test' });
      });

      // The console.error should have been called with source: 'manual'
      expect(console.error).toHaveBeenCalledWith(
        '[CrashReporter] Error reported:',
        expect.objectContaining({
          source: 'manual',
          component: 'TestComponent',
        })
      );
    });
  });
});
