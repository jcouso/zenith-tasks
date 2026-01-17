// src/components/views/RenameTagDialog.tsx
import { useState, useRef, useCallback } from 'react';
import { Modal, Button, Input } from '@/components/ui';
import { validateTag } from '@/lib/utils/tags';

export interface RenameTagDialogProps {
  /** Whether the dialog is open */
  isOpen: boolean;
  /** Callback when dialog should close */
  onClose: () => void;
  /** The current tag name being renamed */
  tagName: string;
  /** Number of tasks that will be affected */
  affectedCount: number;
  /** Callback when rename is confirmed */
  onConfirm: (newName: string) => Promise<void>;
  /** Whether a rename operation is in progress */
  isLoading?: boolean;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Dialog for renaming a tag across all tasks.
 *
 * Features:
 * - Input validation (non-empty, max length, valid characters)
 * - Shows number of affected tasks
 * - Auto-focuses input on open
 * - Loading state during rename operation
 * - Error display for validation failures
 *
 * @example
 * ```tsx
 * <RenameTagDialog
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   tagName="work"
 *   affectedCount={5}
 *   onConfirm={async (newName) => {
 *     await renameTag('work', newName);
 *   }}
 * />
 * ```
 */
export function RenameTagDialog({
  isOpen,
  onClose,
  tagName,
  affectedCount,
  onConfirm,
  isLoading = false,
  'data-testid': testId = 'rename-tag-dialog',
}: RenameTagDialogProps) {
  const [newName, setNewName] = useState(tagName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Track the last known tagName for comparison
  const [lastTagName, setLastTagName] = useState(tagName);

  // Reset state when tagName changes
  if (lastTagName !== tagName) {
    setLastTagName(tagName);
    setNewName(tagName);
    setError(null);
  }

  // Validate input on change
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setNewName(value);

      // Clear error when user starts typing
      if (error) {
        setError(null);
      }
    },
    [error]
  );

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = newName.trim();

    // Validate the new tag name
    const validation = validateTag(trimmed);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid tag name');
      return;
    }

    // Check if it's the same name (case-insensitive)
    if (trimmed.toLowerCase() === tagName.toLowerCase()) {
      setError('New name must be different from current name');
      return;
    }

    onConfirm(trimmed)
      .then(() => {
        onClose();
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to rename tag');
      });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      initialFocusRef={inputRef}
      data-testid={testId}
    >
      <Modal.Header>Rename Tag</Modal.Header>
      <Modal.Body>
        <form onSubmit={handleSubmit} id="rename-tag-form">
          <div className="space-y-4">
            <p className="text-sm text-content-secondary">
              Renaming <span className="font-medium text-content-primary">"{tagName}"</span> will
              update {affectedCount} task{affectedCount !== 1 ? 's' : ''}.
            </p>

            <Input
              ref={inputRef}
              label="New tag name"
              value={newName}
              onChange={handleChange}
              {...(error ? { error } : {})}
              placeholder="Enter new tag name"
              maxLength={30}
              disabled={isLoading}
              required
              data-testid={`${testId}-input`}
            />
          </div>
        </form>
      </Modal.Body>
      <Modal.Footer>
        <Button
          variant="ghost"
          onClick={onClose}
          disabled={isLoading}
          data-testid={`${testId}-cancel`}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="rename-tag-form"
          variant="primary"
          loading={isLoading}
          disabled={!newName.trim() || isLoading}
          data-testid={`${testId}-confirm`}
        >
          Rename
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

RenameTagDialog.displayName = 'RenameTagDialog';

export default RenameTagDialog;
