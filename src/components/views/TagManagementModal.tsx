// src/components/views/TagManagementModal.tsx
import { useState, useMemo, useCallback, useRef } from 'react';
import { Search, Pencil, Trash2, ArrowUpDown } from 'lucide-react';
import { Modal, Button, Input, Icon } from '@/components/ui';
import { RenameTagDialog } from './RenameTagDialog';
import { DeleteTagConfirmDialog } from './DeleteTagConfirmDialog';
import { useTagManagement, type TagManagementResult } from '@/hooks/useTagManagement';
import { cn } from '@/lib/cn';

type SortField = 'name' | 'count';
type SortDirection = 'asc' | 'desc';

export interface TagManagementModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Callback after successful rename */
  onRenameSuccess?: (oldName: string, newName: string, affected: number) => void;
  /** Callback after successful delete */
  onDeleteSuccess?: (tagName: string, affected: number) => void;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Modal for bulk tag management.
 *
 * Features:
 * - Lists all tags with task counts
 * - Search/filter within modal
 * - Sort by name or count
 * - Rename and delete actions for each tag
 * - Focus trap for accessibility
 * - Keyboard navigation
 *
 * @example
 * ```tsx
 * <TagManagementModal
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   onRenameSuccess={(old, new, count) => toast.success(`Renamed!`)}
 *   onDeleteSuccess={(name, count) => toast.success(`Deleted!`)}
 * />
 * ```
 */
export function TagManagementModal({
  isOpen,
  onClose,
  onRenameSuccess,
  onDeleteSuccess,
  'data-testid': testId = 'tag-management-modal',
}: TagManagementModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [selectedTag, setSelectedTag] = useState<{
    name: string;
    canonical: string;
    count: number;
  } | null>(null);
  const [dialogType, setDialogType] = useState<'rename' | 'delete' | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const { tagStats, renameTag, deleteTag, isRenaming, isDeleting } = useTagManagement();

  // Filter and sort tags
  const filteredAndSortedTags = useMemo(() => {
    let filtered = tagStats;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((tag) => tag.name.toLowerCase().includes(query));
    }

    // Apply sort
    const sorted = [...filtered].sort((a, b) => {
      if (sortField === 'name') {
        const comparison = a.name.localeCompare(b.name);
        return sortDirection === 'asc' ? comparison : -comparison;
      } else {
        const comparison = a.count - b.count;
        return sortDirection === 'asc' ? comparison : -comparison;
      }
    });

    return sorted;
  }, [tagStats, searchQuery, sortField, sortDirection]);

  // Handle sort toggle
  const handleSortToggle = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection('asc');
      }
    },
    [sortField]
  );

  // Handle rename action
  const handleRenameClick = useCallback(
    (tag: { name: string; canonical: string; count: number }) => {
      setSelectedTag(tag);
      setDialogType('rename');
    },
    []
  );

  // Handle delete action
  const handleDeleteClick = useCallback(
    (tag: { name: string; canonical: string; count: number }) => {
      setSelectedTag(tag);
      setDialogType('delete');
    },
    []
  );

  // Handle rename confirmation
  const handleRenameConfirm = useCallback(
    async (newName: string): Promise<void> => {
      if (!selectedTag) return;
      const result: TagManagementResult = await renameTag(selectedTag.canonical, newName);
      onRenameSuccess?.(selectedTag.name, newName, result.affected);
      setDialogType(null);
      setSelectedTag(null);
    },
    [selectedTag, renameTag, onRenameSuccess]
  );

  // Handle delete confirmation
  const handleDeleteConfirm = useCallback(async (): Promise<void> => {
    if (!selectedTag) return;
    const result: TagManagementResult = await deleteTag(selectedTag.canonical);
    onDeleteSuccess?.(selectedTag.name, result.affected);
    setDialogType(null);
    setSelectedTag(null);
  }, [selectedTag, deleteTag, onDeleteSuccess]);

  // Close dialog
  const handleDialogClose = useCallback(() => {
    setDialogType(null);
    setSelectedTag(null);
  }, []);

  // Reset state when modal closes
  const handleClose = useCallback(() => {
    setSearchQuery('');
    setDialogType(null);
    setSelectedTag(null);
    onClose();
  }, [onClose]);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="lg"
        initialFocusRef={searchInputRef}
        data-testid={testId}
      >
        <Modal.Header>Manage Tags</Modal.Header>
        <Modal.Body className="p-0">
          <div className="flex flex-col h-[400px]">
            {/* Search and Sort Controls */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-surface-tertiary">
              <div className="relative flex-1">
                <Icon
                  icon={Search}
                  size="sm"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted"
                />
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tags..."
                  className="pl-9"
                  data-testid={`${testId}-search`}
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSortToggle('name')}
                className={cn('gap-1', sortField === 'name' && 'text-accent')}
                aria-label={`Sort by name ${sortField === 'name' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : ''}`}
                data-testid={`${testId}-sort-name`}
              >
                Name
                {sortField === 'name' && (
                  <Icon
                    icon={ArrowUpDown}
                    size="sm"
                    className={sortDirection === 'desc' ? 'rotate-180' : ''}
                  />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSortToggle('count')}
                className={cn('gap-1', sortField === 'count' && 'text-accent')}
                aria-label={`Sort by count ${sortField === 'count' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : ''}`}
                data-testid={`${testId}-sort-count`}
              >
                Count
                {sortField === 'count' && (
                  <Icon
                    icon={ArrowUpDown}
                    size="sm"
                    className={sortDirection === 'desc' ? 'rotate-180' : ''}
                  />
                )}
              </Button>
            </div>

            {/* Tag List */}
            <div className="flex-1 overflow-y-auto">
              {filteredAndSortedTags.length === 0 ? (
                <div className="flex items-center justify-center h-full text-content-secondary">
                  {searchQuery.trim()
                    ? 'No tags match your search'
                    : 'No tags found. Add tags to your tasks to see them here.'}
                </div>
              ) : (
                <div role="list" className="divide-y divide-border">
                  {filteredAndSortedTags.map((tag) => (
                    <div
                      key={tag.canonical}
                      role="listitem"
                      className="flex items-center justify-between px-4 py-3 hover:bg-surface-secondary"
                      data-testid={`${testId}-tag-${tag.canonical}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-content-primary">{tag.name}</span>
                        <span className="text-xs text-content-muted tabular-nums px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded-full">
                          {tag.count} task{tag.count !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() =>
                            handleRenameClick({
                              name: tag.name,
                              canonical: tag.canonical,
                              count: tag.count,
                            })
                          }
                          aria-label={`Rename ${tag.name}`}
                          data-testid={`${testId}-rename-${tag.canonical}`}
                        >
                          <Icon icon={Pencil} size="sm" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-danger hover:text-danger"
                          onClick={() =>
                            handleDeleteClick({
                              name: tag.name,
                              canonical: tag.canonical,
                              count: tag.count,
                            })
                          }
                          aria-label={`Delete ${tag.name}`}
                          data-testid={`${testId}-delete-${tag.canonical}`}
                        >
                          <Icon icon={Trash2} size="sm" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary */}
            <div className="px-4 py-2 border-t border-surface-tertiary text-xs text-content-secondary">
              {tagStats.length} total tag{tagStats.length !== 1 ? 's' : ''}
              {searchQuery.trim() && ` (${String(filteredAndSortedTags.length)} shown)`}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={handleClose} data-testid={`${testId}-close`}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Rename Dialog */}
      {selectedTag && dialogType === 'rename' && (
        <RenameTagDialog
          isOpen={true}
          onClose={handleDialogClose}
          tagName={selectedTag.name}
          affectedCount={selectedTag.count}
          onConfirm={handleRenameConfirm}
          isLoading={isRenaming}
          data-testid={`${testId}-rename-dialog`}
        />
      )}

      {/* Delete Dialog */}
      {selectedTag && dialogType === 'delete' && (
        <DeleteTagConfirmDialog
          isOpen={true}
          onClose={handleDialogClose}
          tagName={selectedTag.name}
          affectedCount={selectedTag.count}
          onConfirm={handleDeleteConfirm}
          isLoading={isDeleting}
          data-testid={`${testId}-delete-dialog`}
        />
      )}
    </>
  );
}

TagManagementModal.displayName = 'TagManagementModal';

export default TagManagementModal;
