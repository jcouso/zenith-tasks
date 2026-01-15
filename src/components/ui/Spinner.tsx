import { useState, useEffect } from 'react';
import { cn } from '../../lib/cn';

export interface SpinnerProps {
  /** Size variant - maps to pixel dimensions */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Color variant */
  variant?: 'primary' | 'secondary' | 'white';
  /** Optional label to display alongside spinner */
  label?: string;
  /** Delay in ms before showing spinner (prevents flash on fast operations) */
  delay?: number;
  /** Additional CSS classes */
  className?: string;
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
} as const;

const variantMap = {
  primary: 'text-accent',
  secondary: 'text-gray-400',
  white: 'text-white',
} as const;

/**
 * Loading spinner component with size and color variants.
 *
 * Features:
 * - Four sizes: sm (16px), md (24px), lg (32px), xl (48px)
 * - Three color variants: primary (accent), secondary (gray), white
 * - Optional label displayed alongside spinner
 * - Optional delay to prevent flash on fast operations
 * - Accessible with role="status" and aria-label
 * - Respects prefers-reduced-motion (via globals.css)
 */
export function Spinner({
  size = 'md',
  variant = 'primary',
  label,
  delay = 0,
  className,
}: SpinnerProps) {
  // Initialize to true if no delay, false otherwise
  const [visible, setVisible] = useState(delay === 0);

  useEffect(() => {
    // Skip effect if delay is 0 (already visible from initial state)
    if (delay === 0) {
      return;
    }

    const timer = setTimeout(() => {
      setVisible(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);

  if (!visible) {
    return null;
  }

  const spinner = (
    <svg
      className={cn('animate-spin', sizeMap[size], variantMap[variant], className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      role="status"
      aria-label={label ?? 'Loading'}
      data-testid="spinner"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );

  if (label) {
    return (
      <div
        className="flex items-center gap-2"
        role="status"
        aria-label={label}
        data-testid="spinner-with-label"
      >
        {spinner}
        <span className="text-content-secondary text-sm">{label}</span>
      </div>
    );
  }

  return spinner;
}

Spinner.displayName = 'Spinner';
