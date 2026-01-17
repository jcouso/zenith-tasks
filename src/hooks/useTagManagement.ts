// src/hooks/useTagManagement.ts
import { useState, useMemo, useCallback } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import { selectTagStats, type TagStats } from '@/stores/selectors';

/**
 * Result from tag management operations.
 */
export interface TagManagementResult {
  affected: number;
}

/**
 * Return type for the useTagManagement hook.
 */
export interface UseTagManagementResult {
  /** All tag statistics (name, count, taskIds) */
  tagStats: TagStats[];
  /** Rename a tag across all tasks */
  renameTag: (oldName: string, newName: string) => Promise<TagManagementResult>;
  /** Delete a tag from all tasks */
  deleteTag: (tagName: string) => Promise<TagManagementResult>;
  /** Whether a rename operation is in progress */
  isRenaming: boolean;
  /** Whether a delete operation is in progress */
  isDeleting: boolean;
  /** Error message from the last operation, if any */
  error: string | null;
  /** Clear the current error */
  clearError: () => void;
  /** Get stats for a specific tag by canonical name */
  getTagStats: (canonicalName: string) => TagStats | undefined;
}

/**
 * Hook for managing tags across tasks.
 *
 * Provides functionality to:
 * - Get tag statistics (counts, affected tasks)
 * - Rename tags across all tasks
 * - Delete tags from all tasks
 * - Track loading and error states
 *
 * @example
 * ```tsx
 * function TagManager() {
 *   const { tagStats, renameTag, deleteTag, isRenaming, isDeleting, error } = useTagManagement();
 *
 *   const handleRename = async (oldName: string, newName: string) => {
 *     const result = await renameTag(oldName, newName);
 *     console.log(`Renamed tag in ${result.affected} tasks`);
 *   };
 *
 *   return (
 *     <div>
 *       {tagStats.map(tag => (
 *         <div key={tag.canonical}>
 *           {tag.name} ({tag.count} tasks)
 *         </div>
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useTagManagement(): UseTagManagementResult {
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to tasks for tag stats computation
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  // Compute tag stats (memoized)
  const tagStats = useMemo(() => selectTagStats(tasks), [tasks]);

  // Get store actions
  const renameTagAction = useTaskStore((state) => state.renameTag);
  const deleteTagAction = useTaskStore((state) => state.deleteTag);

  // Get stats for a specific tag
  const getTagStats = useCallback(
    (canonicalName: string): TagStats | undefined => {
      return tagStats.find((tag) => tag.canonical === canonicalName.toLowerCase().trim());
    },
    [tagStats]
  );

  // Rename tag with loading/error handling
  const renameTag = useCallback(
    async (oldName: string, newName: string): Promise<TagManagementResult> => {
      setError(null);
      setIsRenaming(true);
      try {
        const result = await renameTagAction(oldName, newName);
        return result;
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'Failed to rename tag';
        setError(errorMessage);
        throw e;
      } finally {
        setIsRenaming(false);
      }
    },
    [renameTagAction]
  );

  // Delete tag with loading/error handling
  const deleteTag = useCallback(
    async (tagName: string): Promise<TagManagementResult> => {
      setError(null);
      setIsDeleting(true);
      try {
        const result = await deleteTagAction(tagName);
        return result;
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'Failed to delete tag';
        setError(errorMessage);
        throw e;
      } finally {
        setIsDeleting(false);
      }
    },
    [deleteTagAction]
  );

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    tagStats,
    renameTag,
    deleteTag,
    isRenaming,
    isDeleting,
    error,
    clearError,
    getTagStats,
  };
}
