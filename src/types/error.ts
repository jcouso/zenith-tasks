// src/types/error.ts
import type { ReactNode, ErrorInfo } from 'react';

/**
 * Structure for storing crash reports in localStorage.
 */
export interface CrashReport {
  /** Unique identifier for the crash report */
  readonly id: string;
  /** ISO timestamp when the error occurred */
  readonly timestamp: string;
  /** Error message */
  readonly message: string;
  /** Stack trace (if available) */
  readonly stack?: string | undefined;
  /** React component stack (if available) */
  readonly componentStack?: string | undefined;
  /** Identifier of which ErrorBoundary caught the error */
  readonly boundaryId?: string | undefined;
  /** Additional context data */
  readonly context?: Record<string, unknown> | undefined;
  /** Source of the crash report: 'boundary' from ErrorBoundary, 'manual' from useCrashReporter */
  readonly source?: 'boundary' | 'manual' | undefined;
}

/**
 * Props for the ErrorBoundary component.
 */
export interface ErrorBoundaryProps {
  /** Child components to render */
  children: ReactNode;
  /**
   * Custom fallback render function. Receives the error and a reset function.
   * If not provided, the default ErrorFallback component is used.
   */
  fallback?: (error: Error, resetErrorBoundary: () => void) => ReactNode;
  /** Callback fired when an error is caught */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Callback fired when the error boundary is reset */
  onReset?: () => void;
  /**
   * Callback fired when maximum reset attempts are exceeded.
   * Useful for showing a more permanent error state or logging.
   */
  onMaxResetsReached?: (error: Error) => void;
  /**
   * Array of values that trigger automatic error boundary reset when changed.
   * Useful for resetting the boundary when route or key props change.
   *
   * **Important**: Should contain primitive values (string, number, boolean)
   * or stable object references. Complex objects will be compared using Object.is
   * which checks reference equality.
   */
  resetKeys?: unknown[];
  /**
   * Maximum number of reset attempts before disabling the retry button.
   * Prevents infinite reset loops when errors keep recurring.
   * @default 3
   */
  maxResets?: number;
  /**
   * Optional identifier for this error boundary.
   * Used in crash reports to identify which boundary caught the error.
   */
  boundaryId?: string;
  /**
   * Override for showing error details. When not specified, defaults to
   * showing details only in development mode (process.env.NODE_ENV !== 'production').
   */
  showErrorDetails?: boolean;
  /**
   * Whether to enable default crash reporting to localStorage.
   * When false (default), you must handle crash reporting via onError callback.
   * Set to true to automatically report crashes in addition to onError.
   * @default false
   */
  enableDefaultReporting?: boolean;
  /**
   * Whether to auto-focus the retry button when error occurs.
   * Passed through to the default ErrorFallback component.
   * Has no effect when using a custom fallback.
   * @default true
   */
  autoFocusRetry?: boolean;
}

/**
 * Internal state for the ErrorBoundary component.
 */
export interface ErrorBoundaryState {
  /** Whether an error has been caught */
  hasError: boolean;
  /** The caught error (if any) */
  error: Error | null;
  /** React error info with component stack */
  errorInfo: ErrorInfo | null;
  /** Number of reset attempts since first error */
  resetCount: number;
  /** Whether max resets has been reached (fires callback only once) */
  maxResetsReached: boolean;
}

/**
 * Props for the ErrorFallback component.
 */
export interface ErrorFallbackProps {
  /** The error that was caught */
  error: Error;
  /** Function to reset the error boundary and retry rendering */
  resetErrorBoundary: () => void;
  /** Ref to the retry button for focus management */
  retryButtonRef?: React.RefObject<HTMLButtonElement | null>;
  /**
   * Whether to auto-focus the retry button when the component mounts.
   * @default true
   */
  autoFocus?: boolean;
  /**
   * Override for showing error details (stack trace).
   * When not specified, defaults to showing details only in development mode.
   */
  showDetails?: boolean | undefined;
  /**
   * Whether the reset button should be disabled (e.g., max resets exceeded).
   */
  resetDisabled?: boolean;
}
