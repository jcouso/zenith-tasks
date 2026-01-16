// src/components/ui/ErrorBoundary.tsx
import { Component, createRef } from 'react';
import type { ErrorInfo, ReactNode, ComponentType } from 'react';
import type { ErrorBoundaryProps, ErrorBoundaryState } from '@/types/error';
import { reportCrash } from '@/utils/crashReporter';
import { ErrorFallback } from './ErrorFallback';

/**
 * Error Boundary component that catches JavaScript errors anywhere in its
 * child component tree, logs those errors, and displays a fallback UI.
 *
 * ## Placement Strategy
 *
 * Error boundaries work best when placed:
 * - At route level to catch errors in entire pages
 * - Around risky third-party components
 * - Around complex feature areas that might fail independently
 * - NOT at very granular levels (too much overhead)
 *
 * ## Limitations
 *
 * Error boundaries do NOT catch errors in:
 * - Event handlers (use try/catch instead)
 * - Asynchronous code (use try/catch or .catch())
 * - Server-side rendering
 * - Errors thrown in the error boundary itself
 *
 * For event handlers and async code, use the `useCrashReporter` hook.
 *
 * ## Usage Examples
 *
 * Basic usage:
 * ```tsx
 * <ErrorBoundary>
 *   <MyComponent />
 * </ErrorBoundary>
 * ```
 *
 * With custom fallback:
 * ```tsx
 * <ErrorBoundary
 *   fallback={(error, reset) => (
 *     <div>
 *       <p>Error: {error.message}</p>
 *       <button onClick={reset}>Retry</button>
 *     </div>
 *   )}
 * >
 *   <MyComponent />
 * </ErrorBoundary>
 * ```
 *
 * With resetKeys for automatic reset:
 * ```tsx
 * <ErrorBoundary
 *   resetKeys={[userId, tabId]}
 *   onReset={() => console.log('Error boundary reset')}
 * >
 *   <UserProfile userId={userId} />
 * </ErrorBoundary>
 * ```
 *
 * With boundary ID and default crash reporting:
 * ```tsx
 * <ErrorBoundary boundaryId="main-content" enableDefaultReporting>
 *   <MainContent />
 * </ErrorBoundary>
 * ```
 *
 * ## Reset Semantics
 *
 * - `resetCount` increments on ANY reset (manual or resetKeys-triggered)
 * - `maxResets` is inclusive (reset allowed when `resetCount < maxResets`)
 * - `onMaxResetsReached` fires once when limit is first exceeded
 * - After limit: reset attempts are ignored, retry button disabled
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private retryButtonRef = createRef<HTMLButtonElement>();
  private lastResetKeysChangeTime?: number;

  /** Default props for ErrorBoundary */
  static defaultProps = {
    maxResets: 3,
    enableDefaultReporting: false,
    autoFocusRetry: true,
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      resetCount: 0,
      maxResetsReached: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  /**
   * Exception-safe crash reporting.
   * Wraps reportCrash in try/catch and suppresses async rejections.
   */
  private safeReportCrash(error: Error, errorInfo: ErrorInfo): void {
    const { enableDefaultReporting = false, boundaryId } = this.props;

    if (!enableDefaultReporting) return;

    try {
      // reportCrash returns void synchronously but may be async in future
      // eslint-disable-next-line @typescript-eslint/no-confusing-void-expression
      const result = reportCrash(error, errorInfo, boundaryId) as void | Promise<void>;
      // Fire-and-forget async, suppress rejections
      if (result instanceof Promise) {
        result.catch(() => {
          /* Intentionally swallow async errors */
        });
      }
    } catch {
      // Never let reporting crash the boundary
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const { onError } = this.props;

    // Store errorInfo in state for component stack access
    this.setState({ errorInfo }, () => {
      // After state is updated, check if max resets has been reached
      this.checkMaxResetsReached();
    });

    // Exception-safe crash reporting (only if enableDefaultReporting is true)
    this.safeReportCrash(error, errorInfo);

    // Call user's onError callback if provided
    onError?.(error, errorInfo);
  }

  componentDidUpdate(
    prevProps: Readonly<ErrorBoundaryProps>,
    prevState: Readonly<ErrorBoundaryState>
  ): void {
    const { autoFocusRetry = true } = this.props;

    // Focus management: when transitioning to error state, focus the retry button
    // Only if autoFocusRetry is enabled and not using custom fallback
    if (autoFocusRetry && !prevState.hasError && this.state.hasError && !this.props.fallback) {
      // Use setTimeout to ensure the DOM has updated
      setTimeout(() => {
        this.retryButtonRef.current?.focus();
      }, 0);
    }

    // Auto-reset when resetKeys change
    if (this.state.hasError && this.resetKeysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      // Dev warning for unstable keys
      if (import.meta.env.MODE !== 'production') {
        const now = Date.now();
        if (this.lastResetKeysChangeTime && now - this.lastResetKeysChangeTime < 100) {
          console.warn('ErrorBoundary: resetKeys changing rapidly - ensure stable references');
        }
        this.lastResetKeysChangeTime = now;
      }
      this.attemptReset();
    }
  }

  /**
   * Compare resetKeys using Object.is for each element.
   */
  private resetKeysChanged(prevKeys?: unknown[], nextKeys?: unknown[]): boolean {
    if (!prevKeys || !nextKeys) return prevKeys !== nextKeys;
    if (prevKeys.length !== nextKeys.length) return true;
    return prevKeys.some((key, i) => !Object.is(key, nextKeys[i]));
  }

  /**
   * Single guarded reset path.
   * Returns true if reset succeeded, false if blocked by maxResets.
   */
  private attemptReset = (): boolean => {
    const { maxResets = 3, onReset } = this.props;
    const { resetCount } = this.state;
    const newResetCount = resetCount + 1;

    // Check if max resets exceeded - don't allow further resets
    if (newResetCount > maxResets) {
      return false; // Reset blocked
    }

    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      resetCount: newResetCount,
    });
    onReset?.();
    return true;
  };

  /**
   * Check if max resets has been reached and fire callback.
   * Called when an error occurs after exhausting reset attempts.
   */
  private checkMaxResetsReached(): void {
    const { maxResets = 3, onMaxResetsReached } = this.props;
    const { resetCount, maxResetsReached, error } = this.state;

    // Fire onMaxResetsReached when we've exhausted all reset attempts
    // and an error has occurred (meaning the user cannot recover)
    if (resetCount >= maxResets && !maxResetsReached && error) {
      this.setState({ maxResetsReached: true });
      onMaxResetsReached?.(error);
    }
  }

  /**
   * Public reset function passed to fallback components.
   * Delegates to attemptReset which handles maxResets logic.
   */
  resetErrorBoundary = (): void => {
    this.attemptReset();
  };

  render(): ReactNode {
    const { hasError, error, resetCount } = this.state;
    const {
      children,
      fallback,
      maxResets = 3,
      showErrorDetails,
      autoFocusRetry = true,
    } = this.props;

    if (hasError && error) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback(error, this.resetErrorBoundary);
      }

      const resetDisabled = resetCount >= maxResets;

      // Use default ErrorFallback component
      // autoFocus is intentional for accessibility - moves focus to recovery action
      return (
        <ErrorFallback
          error={error}
          resetErrorBoundary={this.resetErrorBoundary}
          retryButtonRef={this.retryButtonRef}
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={autoFocusRetry}
          showDetails={showErrorDetails}
          resetDisabled={resetDisabled}
        />
      );
    }

    return children;
  }
}

/**
 * Higher-order component that wraps a component with an ErrorBoundary.
 *
 * @param WrappedComponent - The component to wrap
 * @param errorBoundaryProps - Props to pass to the ErrorBoundary
 * @returns A new component wrapped with ErrorBoundary
 *
 * @example
 * ```tsx
 * const SafeMyComponent = withErrorBoundary(MyComponent, {
 *   boundaryId: 'my-component',
 *   onError: (error) => console.error('MyComponent error:', error),
 * });
 *
 * // Use like: <SafeMyComponent someProp="value" />
 * ```
 */
export function withErrorBoundary<P extends object>(
  WrappedComponent: ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
): ComponentType<P> {
  function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  }

  // Use || instead of ?? because empty string '' should fallback to 'Component'
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';
  WithErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return WithErrorBoundary;
}

export type { ErrorBoundaryProps, ErrorBoundaryState };
