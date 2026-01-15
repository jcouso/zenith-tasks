import { useEffect, useRef, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';
import { Icon } from './Icon';
import type { Toast as ToastType, ToastVariant } from '../../hooks/useToast';

// ============================================================================
// Z-Index Documentation
// ============================================================================
// Toast uses z-[70] (--z-toast in globals.css) to appear above most content
// Z-index scale reference:
// - Dropdown: z-40
// - Modal backdrop: z-50
// - Modal content: z-51
// - Modal nested: z-60
// - Toast: z-70 (this component)
// - Tooltip: z-80

// ============================================================================
// Variant Configurations
// ============================================================================

interface VariantConfig {
  icon: typeof CheckCircle;
  bgClass: string;
  borderClass: string;
  iconClass: string;
  role: 'alert' | 'status';
  ariaLive: 'assertive' | 'polite';
}

const variantConfig: Record<ToastVariant, VariantConfig> = {
  success: {
    icon: CheckCircle,
    bgClass: 'bg-green-50 dark:bg-green-950/50',
    borderClass: 'border-success',
    iconClass: 'text-success',
    role: 'status',
    ariaLive: 'polite',
  },
  error: {
    icon: AlertCircle,
    bgClass: 'bg-red-50 dark:bg-red-950/50',
    borderClass: 'border-danger',
    iconClass: 'text-danger',
    role: 'alert',
    ariaLive: 'assertive',
  },
  warning: {
    icon: AlertTriangle,
    bgClass: 'bg-amber-50 dark:bg-amber-950/50',
    borderClass: 'border-warning',
    iconClass: 'text-warning',
    role: 'alert',
    ariaLive: 'assertive',
  },
  info: {
    icon: Info,
    bgClass: 'bg-blue-50 dark:bg-blue-950/50',
    borderClass: 'border-accent',
    iconClass: 'text-accent',
    role: 'status',
    ariaLive: 'polite',
  },
};

// ============================================================================
// Toast Component
// ============================================================================

export interface ToastProps {
  /** The toast object to render */
  toast: ToastType;
  /** Callback to remove the toast */
  onRemove: (id: string) => void;
}

/**
 * Individual toast notification component.
 *
 * Features:
 * - Four variants: success, error, warning, info
 * - Auto-dismiss with configurable duration
 * - Manual dismiss button
 * - Appropriate ARIA attributes for screen readers
 * - Slide-in animation with prefers-reduced-motion support
 * - Progress bar showing remaining time
 */
export function Toast({ toast, onRemove }: ToastProps) {
  const { id, message, variant, duration, dismissible } = toast;
  const config = variantConfig[variant];
  const progressRef = useRef<HTMLDivElement>(null);
  const isPersistent = duration === 0 || duration === Infinity;

  // Handle dismiss
  const handleDismiss = useCallback(() => {
    onRemove(id);
  }, [id, onRemove]);

  // Handle keyboard dismiss
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (dismissible && (event.key === 'Escape' || event.key === 'Delete')) {
        handleDismiss();
      }
    },
    [dismissible, handleDismiss]
  );

  // Progress bar animation
  useEffect(() => {
    if (isPersistent || !progressRef.current) return;

    const progressBar = progressRef.current;

    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      progressBar.style.width = '0%';
      return;
    }

    // Animate progress bar
    progressBar.style.transition = `width ${String(duration)}ms linear`;
    progressBar.style.width = '100%';

    // Force reflow to ensure the transition starts
    void progressBar.offsetWidth;

    progressBar.style.width = '0%';

    return () => {
      progressBar.style.transition = 'none';
    };
  }, [duration, isPersistent]);

  return (
    <div
      role={config.role}
      aria-live={config.ariaLive}
      aria-atomic="true"
      tabIndex={dismissible ? 0 : undefined}
      onKeyDown={dismissible ? handleKeyDown : undefined}
      className={cn(
        // Base styles
        'relative w-full max-w-sm overflow-hidden',
        'rounded-lg border shadow-lg',
        // Variant styles
        config.bgClass,
        config.borderClass,
        // Animation (respects prefers-reduced-motion via globals.css)
        'motion-safe:animate-in motion-safe:slide-in-from-right-full',
        'motion-safe:duration-200',
        // Focus styles for keyboard interaction
        dismissible && 'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
      )}
    >
      {/* Content */}
      <div className="flex items-start gap-3 p-4">
        {/* Icon */}
        <div className={cn('shrink-0', config.iconClass)}>
          <Icon icon={config.icon} size="md" />
        </div>

        {/* Message */}
        <p className="flex-1 text-sm font-medium text-content-primary">{message}</p>

        {/* Dismiss button */}
        {dismissible && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            aria-label="Dismiss notification"
            className="h-6 w-6 shrink-0 p-0 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <Icon icon={X} size="sm" />
          </Button>
        )}
      </div>

      {/* Progress bar (only for auto-dismiss toasts) */}
      {!isPersistent && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/5 dark:bg-white/10">
          <div
            ref={progressRef}
            className={cn('h-full', config.iconClass.replace('text-', 'bg-'))}
            style={{ width: '100%' }}
          />
        </div>
      )}
    </div>
  );
}

Toast.displayName = 'Toast';
