import { useState, useRef, useCallback, useId, type ReactNode } from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Modal, type ModalSize } from './Modal';
import { Button } from './Button';
import { Icon } from './Icon';

/** Confirm dialog variants */
export type ConfirmDialogVariant = 'danger' | 'warning' | 'info';

/** Variant configuration */
const variantConfig: Record<
  ConfirmDialogVariant,
  {
    icon: typeof AlertTriangle;
    iconColorClass: string;
    confirmButtonVariant: 'danger' | 'primary';
  }
> = {
  danger: {
    icon: AlertTriangle,
    iconColorClass: 'text-danger',
    confirmButtonVariant: 'danger',
  },
  warning: {
    icon: AlertCircle,
    iconColorClass: 'text-warning',
    confirmButtonVariant: 'primary',
  },
  info: {
    icon: Info,
    iconColorClass: 'text-accent',
    confirmButtonVariant: 'primary',
  },
};

export interface ConfirmDialogProps {
  /** Whether the dialog is open */
  isOpen: boolean;
  /** Callback when dialog should close */
  onClose: () => void;
  /**
   * Callback when confirm is clicked.
   * Can be async - dialog will show loading state and remain open on error.
   */
  onConfirm: () => void | Promise<void>;
  /** Dialog title */
  title: string;
  /** Dialog message/description */
  message: ReactNode;
  /** Label for confirm button */
  confirmLabel?: string;
  /** Label for cancel button */
  cancelLabel?: string;
  /** Visual variant affecting icon and button style */
  variant?: ConfirmDialogVariant;
  /** Size of the dialog */
  size?: ModalSize;
  /** Additional class names */
  className?: string;
}

/**
 * Confirmation dialog component for destructive or important actions.
 *
 * Features:
 * - Variant icons (danger, warning, info)
 * - Async onConfirm handling with loading state
 * - Error display on confirmation failure
 * - Auto-focus cancel button for safety
 * - Uses alertdialog role for accessibility
 *
 * @example
 * ```tsx
 * <ConfirmDialog
 *   isOpen={isOpen}
 *   onClose={handleClose}
 *   onConfirm={handleDelete}
 *   title="Delete Task"
 *   message="Are you sure you want to delete this task? This action cannot be undone."
 *   variant="danger"
 *   confirmLabel="Delete"
 * />
 * ```
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'info',
  size = 'sm',
  className,
}: ConfirmDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const messageId = useId();

  const config = variantConfig[variant];
  const IconComponent = config.icon;

  const handleConfirm = useCallback(async () => {
    setError(null);
    setIsLoading(true);

    try {
      await onConfirm();
      // Close only on success
      onClose();
    } catch (err) {
      // Remain open and show error
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [onConfirm, onClose]);

  const handleClose = useCallback(() => {
    if (!isLoading) {
      setError(null);
      onClose();
    }
  }, [isLoading, onClose]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size={size}
      closeOnEscape={!isLoading}
      closeOnBackdrop={!isLoading}
      initialFocusRef={cancelButtonRef}
      aria-label={title}
      className={className}
    >
      {/* Custom content structure for alertdialog */}
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={undefined}
        aria-label={title}
        aria-describedby={messageId}
      >
        <div className="px-6 py-6">
          <div className="flex gap-4">
            {/* Icon */}
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                variant === 'danger' && 'bg-danger/10',
                variant === 'warning' && 'bg-warning/10',
                variant === 'info' && 'bg-accent/10'
              )}
            >
              <Icon icon={IconComponent} size="md" className={config.iconColorClass} />
            </div>

            {/* Content */}
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-content-primary">{title}</h2>
              <p id={messageId} className="mt-2 text-sm text-content-secondary">
                {message}
              </p>

              {/* Error message */}
              {error && (
                <p className="mt-3 text-sm text-danger" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-surface-tertiary px-6 py-4">
          <Button
            ref={cancelButtonRef}
            variant="secondary"
            onClick={handleClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={config.confirmButtonVariant}
            onClick={() => void handleConfirm()}
            loading={isLoading}
            disabled={isLoading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

ConfirmDialog.displayName = 'ConfirmDialog';
