import { forwardRef, useId, useState, useCallback } from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Label text displayed above the input */
  label?: string;
  /** Error message to display below the input */
  error?: string;
  /** Helper text displayed below the input (hidden when error is present) */
  helperText?: string;
  /** Size variant for the input */
  size?: 'sm' | 'md' | 'lg';
}

/** Size variant styles for the input */
const sizeStyles = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-4 text-base',
} as const;

/**
 * Input component with label, error state, and helper text support.
 *
 * Features:
 * - Three sizes: sm, md, lg
 * - Error state with shake animation
 * - Helper text support
 * - Proper ARIA attributes for accessibility
 * - Focus ring (2px) per accessibility spec
 * - Dark mode support via design tokens
 * - ForwardRef for form library compatibility (React Hook Form)
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    label,
    error,
    helperText,
    size = 'md',
    disabled,
    required,
    id: providedId,
    type = 'text',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = providedId ?? generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  // Track if animation should play - resets after animation completes
  const [isAnimating, setIsAnimating] = useState(false);
  // Track the error that triggered animation to detect changes
  const [animationTriggerError, setAnimationTriggerError] = useState<string | undefined>(undefined);

  const hasError = Boolean(error);

  // Detect new errors and trigger animation
  if (error && error !== animationTriggerError) {
    setAnimationTriggerError(error);
    setIsAnimating(true);
  } else if (!error && animationTriggerError) {
    setAnimationTriggerError(undefined);
  }

  // Handler to clear animation state after animation completes
  const handleAnimationEnd = useCallback(() => {
    setIsAnimating(false);
  }, []);

  const showHelper = !hasError && Boolean(helperText);

  // Determine aria-describedby value
  const ariaDescribedBy = hasError ? errorId : showHelper ? helperId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className={cn('text-sm font-medium text-content-primary', disabled && 'opacity-50')}
        >
          {label}
          {required && (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type={type}
        disabled={disabled}
        required={required}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={ariaDescribedBy}
        onAnimationEnd={handleAnimationEnd}
        className={cn(
          // Base styles
          'w-full rounded-md border bg-surface-primary text-content-primary',
          'placeholder:text-content-muted',
          // Transition
          'transition-colors duration-150',
          // Focus styles (2px ring per spec)
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
          // Disabled styles
          'disabled:cursor-not-allowed disabled:opacity-50',
          // Size styles
          sizeStyles[size],
          // Error styles
          hasError ? 'border-danger focus-visible:ring-danger' : 'border-surface-tertiary',
          // Shake animation - only when actively animating
          isAnimating && 'animate-shake',
          className
        )}
        {...props}
      />
      {hasError && (
        <p id={errorId} className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {showHelper && (
        <p id={helperId} className="text-sm text-content-secondary">
          {helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';
