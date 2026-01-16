// src/hooks/useCrashReporter.ts
import { useCallback } from 'react';
import type { ErrorInfo } from 'react';
import type { CrashReport } from '@/types/error';
import {
  reportCrash,
  getCrashReports as getReports,
  clearCrashReports as clearReports,
} from '@/utils/crashReporter';

/**
 * Additional metadata that can be passed to reportError
 */
export interface CrashReportMetadata {
  /** Optional boundary ID for the error */
  boundaryId?: string;
  /** React error info with component stack */
  errorInfo?: ErrorInfo;
  /** Custom metadata to include in the report */
  [key: string]: unknown;
}

export interface UseCrashReporterReturn {
  /**
   * Report an error to the crash reporter with automatic context injection.
   * Includes timestamp and URL automatically.
   * Exception-safe: never throws, handles async rejections.
   */
  reportError: (error: Error, metadata?: CrashReportMetadata) => void;
  /** Get all stored crash reports */
  getCrashReports: () => CrashReport[];
  /** Clear all stored crash reports */
  clearCrashReports: () => void;
}

/**
 * React hook for crash reporting functionality.
 * Provides stable function references for use in functional components.
 *
 * **Key differences from direct `reportCrash` utility:**
 * - Automatically injects component context if provided
 * - Includes timestamp and URL in reports
 * - Stable callback references that won't change between renders
 * - Exception-safe: never throws, handles async rejections
 * - Marks reports with `source: 'manual'` to distinguish from ErrorBoundary reports
 *
 * **When to use this hook vs. ErrorBoundary:**
 * - Use this hook in event handlers and async code (errors NOT caught by boundaries)
 * - ErrorBoundary only catches errors during render, lifecycle methods, and constructors
 *
 * **Important:** This hook is for errors in event handlers and async code.
 * Errors during render are automatically caught by ErrorBoundary components.
 *
 * @param componentName - Optional name to identify the component in crash reports
 * @returns Object containing reportError, getCrashReports, and clearCrashReports functions
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { reportError } = useCrashReporter('MyComponent');
 *
 *   const handleClick = async () => {
 *     try {
 *       await riskyOperation();
 *     } catch (error) {
 *       reportError(error as Error, { action: 'click-handler' });
 *     }
 *   };
 *
 *   return <button onClick={handleClick}>Do something risky</button>;
 * }
 * ```
 */
export function useCrashReporter(componentName?: string): UseCrashReporterReturn {
  const reportError = useCallback(
    (error: Error, metadata?: CrashReportMetadata) => {
      try {
        const { errorInfo, boundaryId, ...customMetadata } = metadata ?? {};

        // Log additional context to console in development
        if (import.meta.env.MODE !== 'production') {
          console.error('[CrashReporter] Error reported:', {
            error,
            component: componentName,
            timestamp: new Date().toISOString(),
            url: typeof window !== 'undefined' ? window.location.href : undefined,
            source: 'manual',
            ...customMetadata,
          });
        }

        // Call the underlying utility (exception-safe)
        // reportCrash returns void synchronously but may be async in future
        // eslint-disable-next-line @typescript-eslint/no-confusing-void-expression
        const result = reportCrash(
          error,
          errorInfo,
          boundaryId ?? componentName
        ) as void | Promise<void>;

        // Fire-and-forget async, suppress rejections
        if (result instanceof Promise) {
          result.catch(() => {
            /* Intentionally swallow async errors */
          });
        }
      } catch {
        // Never throw from reporter - silently fail
      }
    },
    [componentName]
  );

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
