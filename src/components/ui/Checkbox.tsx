import { forwardRef, useId, useState, useCallback } from 'react';
import { cn } from '../../lib/cn';

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'type'
> {
  /** Label text displayed next to the checkbox */
  label?: string;
  /** Size variant for the checkbox */
  size?: 'sm' | 'md' | 'lg';
}

/** Size configurations for checkbox variants */
const sizeConfig = {
  sm: {
    box: 'w-4 h-4',
    checkmark: { width: 16, height: 16, strokeWidth: 2 },
  },
  md: {
    box: 'w-5 h-5',
    checkmark: { width: 20, height: 20, strokeWidth: 2.5 },
  },
  lg: {
    box: 'w-6 h-6',
    checkmark: { width: 24, height: 24, strokeWidth: 3 },
  },
} as const;

/**
 * Checkbox component with satisfying "pop" animation on completion.
 *
 * Features:
 * - Three sizes: sm (16px), md (20px), lg (24px)
 * - "Pop" animation when checked
 * - Checkmark draw animation using SVG stroke
 * - 44x44px minimum touch target for accessibility
 * - Proper ARIA attributes
 * - ForwardRef for form library compatibility (React Hook Form)
 * - Supports both controlled and uncontrolled modes
 * - Respects prefers-reduced-motion via globals.css
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    className,
    label,
    size = 'md',
    disabled,
    checked: controlledChecked,
    defaultChecked,
    onChange,
    id: providedId,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = providedId ?? generatedId;

  // Support both controlled and uncontrolled modes
  const isControlled = controlledChecked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false);
  const isChecked = isControlled ? controlledChecked : internalChecked;

  // Track animation state
  const [isAnimating, setIsAnimating] = useState(false);
  // Track previous checked state to detect transitions
  const [wasChecked, setWasChecked] = useState(isChecked);

  // Detect transition from unchecked to checked
  if (isChecked && !wasChecked) {
    setWasChecked(true);
    setIsAnimating(true);
  } else if (!isChecked && wasChecked) {
    setWasChecked(false);
  }

  // Handler to clear pop animation
  const handleAnimationEnd = useCallback(() => {
    setIsAnimating(false);
  }, []);

  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setInternalChecked(event.target.checked);
      }
      onChange?.(event);
    },
    [isControlled, onChange]
  );

  const config = sizeConfig[size];

  return (
    <label
      htmlFor={inputId}
      className={cn(
        // Container with 44px minimum touch target
        'relative inline-flex items-center gap-2 min-h-[44px] min-w-[44px]',
        'cursor-pointer select-none',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      {/* Hidden native checkbox */}
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        {...(isControlled ? { checked: isChecked } : { defaultChecked })}
        onChange={handleChange}
        disabled={disabled}
        className="sr-only peer"
        aria-checked={isChecked}
        {...props}
      />

      {/* Custom checkbox visual */}
      <span
        className={cn(
          // Base styles
          'relative flex items-center justify-center shrink-0',
          'rounded border-2 transition-colors duration-150',
          // Size
          config.box,
          // Unchecked state
          'border-surface-tertiary bg-surface-primary',
          // Checked state
          'peer-checked:border-accent peer-checked:bg-accent',
          // Focus ring (2px per spec) - shown when native input is focused
          'peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2',
          // Pop animation
          isAnimating && 'animate-pop'
        )}
        aria-hidden="true"
        onAnimationEnd={handleAnimationEnd}
      >
        {/* Checkmark SVG */}
        {isChecked && (
          <svg
            width={config.checkmark.width}
            height={config.checkmark.height}
            viewBox="0 0 24 24"
            fill="none"
            className="text-white animate-checkmark-draw"
            aria-hidden="true"
          >
            <path
              d="M5 12l5 5L19 7"
              stroke="currentColor"
              strokeWidth={config.checkmark.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="24"
              strokeDashoffset="0"
            />
          </svg>
        )}
      </span>

      {/* Label text */}
      {label && <span className="text-sm text-content-primary">{label}</span>}
    </label>
  );
});

Checkbox.displayName = 'Checkbox';
