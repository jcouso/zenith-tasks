import { forwardRef } from 'react';
import type { VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Icon } from './Icon';
import { buttonVariants } from './button-variants';

/** Icon size mapping for button sizes */
const iconSizeMap = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
} as const;

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Icon to display before the button text */
  leftIcon?: LucideIcon;
  /** Icon to display after the button text */
  rightIcon?: LucideIcon;
  /** Show loading spinner and disable interaction */
  loading?: boolean;
  /** Make button take full width of container */
  fullWidth?: boolean;
}

/** Loading spinner component - respects prefers-reduced-motion via globals.css */
function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

/** Spinner sizes matching icon sizes */
const spinnerSizeMap = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
} as const;

/**
 * Button component with variants, sizes, icons, and loading state.
 *
 * Features:
 * - Four variants: primary, secondary, ghost, danger
 * - Three sizes: sm, md, lg
 * - Left/right icon support (auto-sized per button size)
 * - Loading state with spinner
 * - Full width option
 * - Accessible focus ring (2px)
 * - Reduced motion support (via globals.css)
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    leftIcon,
    rightIcon,
    loading = false,
    fullWidth = false,
    disabled,
    children,
    type = 'button',
    ...props
  },
  ref
) {
  const resolvedSize = size ?? 'md';
  const iconSize = iconSizeMap[resolvedSize];
  const isDisabled = disabled ?? loading;

  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        buttonVariants({ variant, size: resolvedSize }),
        fullWidth && 'w-full',
        className
      )}
      disabled={isDisabled}
      aria-busy={loading ? true : undefined}
      {...props}
    >
      {loading && <Spinner className={spinnerSizeMap[resolvedSize]} />}
      {!loading && leftIcon && <Icon icon={leftIcon} size={iconSize} />}
      {children}
      {!loading && rightIcon && <Icon icon={rightIcon} size={iconSize} />}
    </button>
  );
});

Button.displayName = 'Button';
