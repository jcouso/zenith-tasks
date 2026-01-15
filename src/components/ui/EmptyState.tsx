import { type ReactNode } from 'react';
import {
  Inbox,
  CheckCircle,
  Search,
  Plus,
  AlertCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from './Button';
import { Icon } from './Icon';
import { EMPTY_STATE_CONTENT, type EmptyStateVariant } from './emptyStateContent';

/** Icon mapping for pre-built variants */
const iconMap: Record<string, LucideIcon> = {
  inbox: Inbox,
  checkCircle: CheckCircle,
  search: Search,
  plus: Plus,
  alertCircle: AlertCircle,
};

export interface EmptyStateAction {
  /** Button label text */
  label: string;
  /** Click handler */
  onClick: () => void;
  /** Button variant (defaults to 'primary' for primary action, 'secondary' for secondary) */
  variant?: ButtonProps['variant'];
}

export interface EmptyStateProps {
  /** Pre-built variant with default content (defaults to 'custom') */
  variant?: EmptyStateVariant;
  /** Title text - overrides variant default when provided, required if variant='custom' */
  title?: string;
  /** Description text - overrides variant default when provided */
  description?: string;
  /** Custom icon - overrides variant default icon */
  icon?: ReactNode;
  /** Simple action using Button component */
  action?: EmptyStateAction;
  /** Custom action renderer for flexibility (takes precedence over action prop) */
  renderAction?: () => ReactNode;
  /** Secondary action */
  secondaryAction?: EmptyStateAction;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Additional CSS classes */
  className?: string;
  /** Custom children content */
  children?: ReactNode;
}

const sizeStyles = {
  sm: {
    container: 'py-6 px-4',
    iconSize: 'md' as const,
    iconWrapper: 'w-12 h-12 mb-3',
    title: 'text-base font-medium',
    description: 'text-sm max-w-xs',
    actions: 'mt-3 gap-2',
  },
  md: {
    container: 'py-10 px-6',
    iconSize: 'lg' as const,
    iconWrapper: 'w-16 h-16 mb-4',
    title: 'text-lg font-semibold',
    description: 'text-sm max-w-sm',
    actions: 'mt-4 gap-3',
  },
  lg: {
    container: 'py-16 px-8',
    iconSize: 'xl' as const,
    iconWrapper: 'w-20 h-20 mb-5',
    title: 'text-xl font-semibold',
    description: 'text-base max-w-md',
    actions: 'mt-6 gap-3',
  },
};

/**
 * Empty state component for displaying when no content is available.
 *
 * Features:
 * - Pre-built variants: inbox, today, search, tasks, error
 * - Props override variant defaults when provided
 * - Flexible action rendering via action prop or renderAction
 * - Three size variants: sm, md, lg
 * - Proper accessibility with heading hierarchy
 * - Dark mode support
 */
export function EmptyState({
  variant = 'custom',
  title: titleProp,
  description: descriptionProp,
  icon: iconProp,
  action,
  renderAction,
  secondaryAction,
  size = 'md',
  className,
  children,
}: EmptyStateProps) {
  const styles = sizeStyles[size];

  // Get variant defaults if not custom
  const variantContent =
    variant !== 'custom' ? EMPTY_STATE_CONTENT[variant] : null;

  // Props override variant defaults
  const title = titleProp ?? variantContent?.title;
  const description = descriptionProp ?? variantContent?.description;

  // Resolve icon: prop > variant default > null
  let resolvedIcon = iconProp;
  if (!resolvedIcon && variantContent?.iconName) {
    const IconComponent = iconMap[variantContent.iconName];
    if (IconComponent) {
      resolvedIcon = (
        <Icon
          icon={IconComponent}
          size={styles.iconSize}
          className="text-content-muted"
        />
      );
    }
  }

  // Dev warning for missing title with custom variant
  if (process.env.NODE_ENV === 'development' && variant === 'custom' && !title) {
    console.warn(
      'EmptyState: title is required when variant is "custom". Please provide a title prop.'
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        styles.container,
        className
      )}
      role="region"
      aria-label={title || 'Empty state'}
      data-testid="empty-state"
    >
      {/* Icon placeholder */}
      {resolvedIcon && (
        <div
          className={cn(
            'flex items-center justify-center rounded-full',
            'bg-gray-100 dark:bg-gray-800',
            styles.iconWrapper
          )}
          aria-hidden="true"
        >
          {resolvedIcon}
        </div>
      )}

      {/* Title */}
      {title && (
        <h3 className={cn('text-content-primary', styles.title)}>{title}</h3>
      )}

      {/* Description */}
      {description && (
        <p className={cn('text-content-secondary mt-2', styles.description)}>
          {description}
        </p>
      )}

      {/* Custom children */}
      {children}

      {/* Actions */}
      {(renderAction || action || secondaryAction) && (
        <div className={cn('flex items-center', styles.actions)}>
          {renderAction ? (
            renderAction()
          ) : (
            <>
              {action && (
                <Button
                  variant={action.variant || 'primary'}
                  size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'}
                  onClick={action.onClick}
                >
                  {action.label}
                </Button>
              )}
              {secondaryAction && (
                <Button
                  variant={secondaryAction.variant || 'secondary'}
                  size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'}
                  onClick={secondaryAction.onClick}
                >
                  {secondaryAction.label}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

EmptyState.displayName = 'EmptyState';
