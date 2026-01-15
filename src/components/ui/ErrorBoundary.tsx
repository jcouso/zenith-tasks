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
 * With boundary ID for crash reports:
 * ```tsx
 * <ErrorBoundary boundaryId="main-content">
 *   <MainContent />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private retryButtonRef = createRef<HTMLButtonElement>();

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Store errorInfo in state for component stack access
    this.setState({ errorInfo });

    // Report to crash reporter utility
    reportCrash(error, errorInfo, this.props.boundaryId);

    // Call user's onError callback if provided
    this.props.onError?.(error, errorInfo);
  }

  componentDidUpdate(
    prevProps: Readonly<ErrorBoundaryProps>,
    prevState: Readonly<ErrorBoundaryState>
  ): void {
    // Focus management: when transitioning to error state, focus the retry button
    if (!prevState.hasError && this.state.hasError) {
      // Use setTimeout to ensure the DOM has updated
      setTimeout(() => {
        this.retryButtonRef.current?.focus();
      }, 0);
    }

    // Auto-reset when resetKeys change
    const { resetKeys } = this.props;
    const { resetKeys: prevResetKeys } = prevProps;

    if (
      this.state.hasError &&
      resetKeys !== undefined &&
      prevResetKeys !== undefined &&
      !areArraysShallowEqual(resetKeys, prevResetKeys)
    ) {
      this.resetErrorBoundary();
    }
  }

  resetErrorBoundary = (): void => {
    this.props.onReset?.();
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render(): ReactNode {
    const { hasError, error } = this.state;
    const { children, fallback } = this.props;

    if (hasError && error) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback(error, this.resetErrorBoundary);
      }

      // Use default ErrorFallback component
      return (
        <ErrorFallback
          error={error}
          resetErrorBoundary={this.resetErrorBoundary}
          retryButtonRef={this.retryButtonRef}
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

/**
 * Shallow comparison of two arrays.
 */
function areArraysShallowEqual(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

export type { ErrorBoundaryProps, ErrorBoundaryState };
