// src/hooks/useCrashReporter.ts
import { useCallback } from 'react';
import type { ErrorInfo } from 'react';
import type { CrashReport } from '@/types/error';
import {
  reportCrash,
  getCrashReports as getReports,
  clearCrashReports as clearReports,
} from '@/utils/crashReporter';

export interface UseCrashReporterReturn {
  /** Report an error to the crash reporter */
  reportError: (error: Error, errorInfo?: ErrorInfo, boundaryId?: string) => void;
  /** Get all stored crash reports */
  getCrashReports: () => CrashReport[];
  /** Clear all stored crash reports */
  clearCrashReports: () => void;
}

/**
 * React hook for crash reporting functionality.
 * Provides stable function references for use in functional components.
 *
 * For class components (like ErrorBoundary), use the utility functions
 * from @/utils/crashReporter directly.
 *
 * @returns Object containing reportError, getCrashReports, and clearCrashReports functions
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { reportError } = useCrashReporter();
 *
 *   const handleClick = async () => {
 *     try {
 *       await riskyOperation();
 *     } catch (error) {
 *       reportError(error as Error);
 *     }
 *   };
 *
 *   return <button onClick={handleClick}>Do something risky</button>;
 * }
 * ```
 */
export function useCrashReporter(): UseCrashReporterReturn {
  const reportError = useCallback((error: Error, errorInfo?: ErrorInfo, boundaryId?: string) => {
    reportCrash(error, errorInfo, boundaryId);
  }, []);

  const getCrashReports = useCallback(() => {
    return getReports();
  }, []);

  const clearCrashReports = useCallback(() => {
    clearReports();
  }, []);

  return {
    reportError,
    getCrashReports,
    clearCrashReports,
  };
}
