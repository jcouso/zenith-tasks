// src/components/ui/ErrorFallback.tsx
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
 * - Collapsible stack trace (hidden by default via details element)
 * - "Try Again" button to reset error boundary
 * - "Reload Page" button for full page refresh
 * - Accessible with role="alert" and aria-live="assertive"
 * - Supports both light and dark modes
 * - Respects prefers-reduced-motion
 */
export function ErrorFallback({ error, resetErrorBoundary, retryButtonRef }: ErrorFallbackProps) {
  const handleReload = () => {
    window.location.reload();
  };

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

      {/* Show stack trace in collapsible details (available in all environments) */}
      {error.stack && (
        <details className="w-full max-w-lg mb-4 text-left">
          <summary className="cursor-pointer text-xs text-red-500 dark:text-red-400 hover:underline">
            Show error details
          </summary>
          <pre className="mt-2 p-3 bg-red-100 dark:bg-red-900/40 rounded text-xs text-red-700 dark:text-red-300 overflow-auto max-h-48 whitespace-pre-wrap break-words">
            {error.stack}
          </pre>
        </details>
      )}

      <div className="flex gap-3 flex-wrap justify-center">
        <Button
          ref={retryButtonRef}
          variant="primary"
          size="md"
          leftIcon={RotateCcw}
          onClick={resetErrorBoundary}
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
