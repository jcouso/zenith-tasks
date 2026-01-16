// src/components/ui/ErrorFallback.tsx
import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import type { ErrorFallbackProps } from '@/types/error';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { Icon } from './Icon';

/**
 * Default fallback UI for ErrorBoundary.
 * Displays error information with recovery options.
 *
 * Features:
 * - Warning icon and heading
 * - Error message display
 * - Collapsible stack trace (controlled by showDetails prop)
 * - "Try Again" button to reset error boundary (can be disabled)
 * - "Reload Page" button for full page refresh
 * - Accessible with role="alert" and aria-live="assertive"
 * - Supports both light and dark modes
 * - Respects prefers-reduced-motion
 * - Auto-focus on retry button for accessibility
 *
 * @example
 * ```tsx
 * <ErrorFallback
 *   error={new Error('Something went wrong')}
 *   resetErrorBoundary={() => console.log('Reset!')}
 *   autoFocus={true}
 *   showDetails={false}
 * />
 * ```
 */
export function ErrorFallback({
  error,
  resetErrorBoundary,
  retryButtonRef,
  autoFocus = true,
  showDetails,
  resetDisabled = false,
}: ErrorFallbackProps) {
  // Determine whether to show error details
  // If showDetails is explicitly set, use that value
  // Otherwise, only show in development mode
  const canShowDetails = showDetails ?? import.meta.env.MODE !== 'production';

  const handleReload = () => {
    window.location.reload();
  };

  // Auto-focus the retry button when error fallback mounts
  useEffect(() => {
    if (autoFocus && retryButtonRef?.current && !resetDisabled) {
      // Use requestAnimationFrame to ensure DOM is ready
      requestAnimationFrame(() => {
        retryButtonRef.current?.focus();
      });
    }
  }, [autoFocus, retryButtonRef, resetDisabled]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'flex flex-col items-center justify-center p-6 text-center',
        'bg-red-50 dark:bg-red-900/20',
        'border border-red-200 dark:border-red-800',
        'rounded-lg',
        'min-h-[200px]'
      )}
    >
      <Icon
        icon={AlertTriangle}
        size="xl"
        className="text-red-500 dark:text-red-400 mb-4"
        aria-label="Error"
      />

      <h2 className="text-lg font-semibold text-red-800 dark:text-red-200 mb-2">
        Something went wrong
      </h2>

      <p className="text-sm text-red-600 dark:text-red-300 mb-4 max-w-md">
        {error.message || 'An unexpected error occurred'}
      </p>

      {/* Show stack trace in collapsible details when allowed */}
      {canShowDetails && error.stack && (
        <details className="w-full max-w-lg mb-4 text-left">
          <summary className="cursor-pointer text-xs text-red-500 dark:text-red-400 hover:underline">
            Show error details
          </summary>
          <pre className="mt-2 p-3 bg-red-100 dark:bg-red-900/40 rounded text-xs text-red-700 dark:text-red-300 overflow-auto max-h-48 whitespace-pre-wrap break-words">
            {error.stack}
          </pre>
        </details>
      )}

      {/* Show message when max resets exceeded */}
      {resetDisabled && (
        <p className="text-xs text-red-500 dark:text-red-400 mb-4">
          Unable to recover. Please reload the page.
        </p>
      )}

      <div className="flex gap-3 flex-wrap justify-center">
        <Button
          ref={retryButtonRef}
          variant="primary"
          size="md"
          leftIcon={RotateCcw}
          onClick={resetErrorBoundary}
          disabled={resetDisabled}
          aria-disabled={resetDisabled}
        >
          Try Again
        </Button>

        <Button variant="secondary" size="md" leftIcon={RefreshCw} onClick={handleReload}>
          Reload Page
        </Button>
      </div>
    </div>
  );
}

export type { ErrorFallbackProps };
