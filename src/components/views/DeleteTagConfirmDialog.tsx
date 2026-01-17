// src/components/views/DeleteTagConfirmDialog.tsx
import { useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal, Button, Icon } from '@/components/ui';

export interface DeleteTagConfirmDialogProps {
  /** Whether the dialog is open */
  isOpen: boolean;
  /** Callback when dialog should close */
  onClose: () => void;
  /** The tag name being deleted */
  tagName: string;
  /** Number of tasks that will be affected */
  affectedCount: number;
  /** Callback when deletion is confirmed */
  onConfirm: () => Promise<void>;
  /** Whether a delete operation is in progress */
  isLoading?: boolean;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Confirmation dialog for deleting a tag from all tasks.
 *
 * Features:
 * - Clear warning message with affected task count
 * - Warning that action cannot be undone
 * - Danger-styled confirm button
 * - Loading state during delete operation
 * - Focus trap for accessibility
 *
 * @example
 * ```tsx
 * <DeleteTagConfirmDialog
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   tagName="work"
 *   affectedCount={5}
 *   onConfirm={async () => {
 *     await deleteTag('work');
 *   }}
 * />
 * ```
 */
export function DeleteTagConfirmDialog({
  isOpen,
  onClose,
  tagName,
  affectedCount,
  onConfirm,
  isLoading = false,
  'data-testid': testId = 'delete-tag-dialog',
}: DeleteTagConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  const handleConfirm = () => {
    onConfirm()
      .then(() => {
        onClose();
      })
      .catch(() => {
        // Error is handled by parent component
      });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      initialFocusRef={cancelRef}
      data-testid={testId}
    >
      <Modal.Header>Delete Tag</Modal.Header>
      <Modal.Body>
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <Icon icon={AlertTriangle} size="md" className="text-danger" />
            </div>
            <div className="space-y-2">
              <p className="text-sm text-content-primary font-medium">
                Are you sure you want to delete "{tagName}"?
              </p>
              <p className="text-sm text-content-secondary">
                This will remove the tag from {affectedCount} task{affectedCount !== 1 ? 's' : ''}.
                {affectedCount === 1 ? ' The task' : ' The tasks'} will remain, but without this
                tag.
              </p>
              <p className="text-sm text-danger font-medium">This action cannot be undone.</p>
            </div>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button
          ref={cancelRef}
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
          data-testid={`${testId}-cancel`}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          loading={isLoading}
          disabled={isLoading}
          data-testid={`${testId}-confirm`}
        >
          Delete Tag
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

DeleteTagConfirmDialog.displayName = 'DeleteTagConfirmDialog';

export default DeleteTagConfirmDialog;
