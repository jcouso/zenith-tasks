// src/components/views/TagActionMenu.tsx
import { useState, useCallback } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Dropdown, Icon } from '@/components/ui';
import { RenameTagDialog } from './RenameTagDialog';
import { DeleteTagConfirmDialog } from './DeleteTagConfirmDialog';
import { useTagManagement } from '@/hooks/useTagManagement';
import { cn } from '@/lib/cn';

export interface TagActionMenuProps {
  /** The tag name (display form) */
  tagName: string;
  /** The canonical tag key (lowercase) */
  canonical: string;
  /** Number of tasks with this tag */
  taskCount: number;
  /** Callback after successful rename */
  onRenameSuccess?: (oldName: string, newName: string, affected: number) => void;
  /** Callback after successful delete */
  onDeleteSuccess?: (tagName: string, affected: number) => void;
  /** Size of the trigger button */
  size?: 'sm' | 'md';
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Dropdown menu with rename and delete actions for a tag.
 *
 * Features:
 * - Dropdown menu with rename and delete options
 * - Opens RenameTagDialog on rename action
 * - Opens DeleteTagConfirmDialog on delete action
 * - Click on trigger stops propagation (prevents tag filtering)
 * - Keyboard accessible
 *
 * @example
 * ```tsx
 * <TagActionMenu
 *   tagName="work"
 *   canonical="work"
 *   taskCount={5}
 *   onRenameSuccess={(old, new, count) => toast.success(`Renamed ${old} to ${new}`)}
 *   onDeleteSuccess={(name, count) => toast.success(`Deleted ${name}`)}
 * />
 * ```
 */
export function TagActionMenu({
  tagName,
  canonical,
  taskCount,
  onRenameSuccess,
  onDeleteSuccess,
  size = 'sm',
  'data-testid': testId = 'tag-action-menu',
}: TagActionMenuProps) {
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { renameTag, deleteTag, isRenaming, isDeleting } = useTagManagement();

  const handleRenameClick = useCallback(() => {
    setIsRenameOpen(true);
  }, []);

  const handleDeleteClick = useCallback(() => {
    setIsDeleteOpen(true);
  }, []);

  const handleRenameConfirm = useCallback(
    async (newName: string) => {
      const result = await renameTag(canonical, newName);
      onRenameSuccess?.(tagName, newName, result.affected);
    },
    [renameTag, canonical, tagName, onRenameSuccess]
  );

  const handleDeleteConfirm = useCallback(async () => {
    const result = await deleteTag(canonical);
    onDeleteSuccess?.(tagName, result.affected);
  }, [deleteTag, canonical, tagName, onDeleteSuccess]);

  // Stop propagation on container click/keydown to prevent tag filtering
  const handleContainerClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleContainerKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Prevent Enter/Space from triggering parent button
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
    }
  }, []);

  return (
    <>
      {/* Wrapper span stops click/keyboard propagation to parent button */}
      <span onClick={handleContainerClick} onKeyDown={handleContainerKeyDown} role="presentation">
        <Dropdown placement="bottom">
          <Dropdown.Trigger
            className={cn(
              'inline-flex items-center justify-center rounded',
              'hover:bg-surface-secondary',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset',
              size === 'sm' ? 'h-6 w-6' : 'h-8 w-8'
            )}
            aria-label={`Actions for ${tagName}`}
            data-testid={testId}
          >
            <Icon icon={MoreHorizontal} size={size} />
          </Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item icon={Pencil} onSelect={handleRenameClick}>
              Rename
            </Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item icon={Trash2} onSelect={handleDeleteClick} destructive>
              Delete
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </span>

      <RenameTagDialog
        isOpen={isRenameOpen}
        onClose={() => setIsRenameOpen(false)}
        tagName={tagName}
        affectedCount={taskCount}
        onConfirm={handleRenameConfirm}
        isLoading={isRenaming}
        data-testid={`${testId}-rename-dialog`}
      />

      <DeleteTagConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        tagName={tagName}
        affectedCount={taskCount}
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
        data-testid={`${testId}-delete-dialog`}
      />
    </>
  );
}

TagActionMenu.displayName = 'TagActionMenu';

export default TagActionMenu;
