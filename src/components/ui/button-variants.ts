import { cva } from 'class-variance-authority';

/**
 * Button variant styles using class-variance-authority.
 * Exported for reuse by other components that need button-like styling.
 */
export const buttonVariants = cva(
  [
    // Base styles
    'inline-flex items-center justify-center',
    'font-medium',
    'rounded-md',
    'transition-colors duration-150',
    // Focus styles (2px ring per spec)
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
    // Disabled styles
    'disabled:pointer-events-none disabled:opacity-50',
    // Reduced motion handled globally in globals.css
  ],
  {
    variants: {
      variant: {
        primary: ['bg-accent text-white', 'hover:bg-accent-hover', 'active:bg-accent-hover'],
        secondary: [
          'bg-surface-secondary text-content-primary',
          'border border-surface-tertiary',
          'hover:bg-surface-tertiary',
          'active:bg-surface-tertiary',
        ],
        ghost: [
          'bg-transparent text-content-primary',
          'hover:bg-surface-tertiary',
          'active:bg-surface-tertiary',
        ],
        danger: ['bg-danger text-white', 'hover:brightness-90', 'active:brightness-90'],
      },
      size: {
        sm: 'h-8 px-3 text-sm gap-1.5',
        md: 'h-10 px-4 text-sm gap-2',
        lg: 'h-12 px-6 text-base gap-2.5',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);
