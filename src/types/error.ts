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
   * Array of values that trigger automatic error boundary reset when changed.
   * Useful for resetting the boundary when route or key props change.
   */
  resetKeys?: unknown[];
  /**
   * Optional identifier for this error boundary.
   * Used in crash reports to identify which boundary caught the error.
   */
  boundaryId?: string;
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
}
