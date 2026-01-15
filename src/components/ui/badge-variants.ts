import { cva } from 'class-variance-authority';

/**
 * Badge variant styles using class-variance-authority.
 * Exported for reuse by other components that need badge-like styling.
 */
export const badgeVariants = cva(
  [
    // Base styles
    'inline-flex items-center',
    'font-medium',
    'rounded-full',
  ],
  {
    variants: {
      variant: {
        default: ['bg-gray-100 text-gray-700', 'dark:bg-gray-800 dark:text-gray-300'],
        p1: ['bg-red-100 text-red-700', 'dark:bg-red-900/30 dark:text-red-400'],
        p2: ['bg-orange-100 text-orange-700', 'dark:bg-orange-900/30 dark:text-orange-400'],
        p3: ['bg-blue-100 text-blue-700', 'dark:bg-blue-900/30 dark:text-blue-400'],
        p4: ['bg-slate-100 text-slate-600', 'dark:bg-slate-800 dark:text-slate-400'],
        success: ['bg-green-100 text-green-700', 'dark:bg-green-900/30 dark:text-green-400'],
        warning: ['bg-amber-100 text-amber-700', 'dark:bg-amber-900/30 dark:text-amber-400'],
        danger: ['bg-red-100 text-red-800', 'dark:bg-red-900/40 dark:text-red-300'],
      },
      size: {
        sm: 'text-xs px-2 py-0.5 gap-1',
        md: 'text-sm px-2.5 py-1 gap-1.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  }
);
