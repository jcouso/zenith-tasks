import type { VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { badgeVariants } from './badge-variants';

/** Base props shared by all badges */
interface BadgeBaseProps extends VariantProps<typeof badgeVariants> {
  /** Badge content */
  children: React.ReactNode;
  /** Optional leading icon (use Icon component at size="sm" for proper sizing) */
  icon?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Badge component props with discriminated union for type-safe dismissible handling.
 * When dismissible=true, onDismiss callback is required.
 */
export type BadgeProps = BadgeBaseProps &
  ({ dismissible?: false; onDismiss?: never } | { dismissible: true; onDismiss: () => void });

/**
 * Badge component for tags, priority indicators, and status labels.
 *
 * @variant 'p1'-'p4' - Task priority indicators (P1=urgent/red, P4=low/gray)
 * @variant 'danger' - Semantic error/warning states (distinct from p1 priority)
 * @variant 'success'/'warning' - Semantic status indicators
 *
 * Icon prop expects Icon component at size="sm" (16px) for proper sizing.
 *
 * @example
 * // Simple tag badge
 * <Badge>Label</Badge>
 *
 * @example
 * // Priority indicator
 * <Badge variant="p1">P1</Badge>
 *
 * @example
 * // Dismissible tag
 * <Badge dismissible onDismiss={() => removeTag(tag)}>
 *   {tag}
 * </Badge>
 */
export function Badge({
  variant,
  size,
  icon,
  dismissible,
  onDismiss,
  className,
  children,
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)}>
      {icon}
      {children}
      {dismissible && (
        <button
          type="button"
          onClick={onDismiss}
          className={cn(
            'relative -mr-0.5 ml-0.5 rounded-full p-0.5',
            'hover:bg-black/10 dark:hover:bg-white/10',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-1'
          )}
          aria-label={`Remove ${typeof children === 'string' ? children : 'item'}`}
        >
          {/* Invisible expanded hit area for touch accessibility (minimum 24x24px) */}
          <span className="absolute -inset-1.5" aria-hidden="true" />
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

Badge.displayName = 'Badge';
