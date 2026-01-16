// src/hooks/useAnimatedDelete.ts
import { useCallback, useRef, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { ANIMATION_DURATION_MS } from '@/lib/constants/animation';

/**
 * Hook that provides an animated delete function for tasks.
 *
 * This hook handles the deferred removal pattern:
 * 1. Marks the task as "removing" in the UI store (triggers exit animation)
 * 2. Waits for the animation duration (150ms)
 * 3. Actually deletes the task from the data store
 *
 * This approach allows exit animations to complete before the task
 * is removed from the DOM.
 *
 * @returns Object with animatedDelete function
 *
 * @example
 * ```tsx
 * const { animatedDelete } = useAnimatedDelete();
 *
 * const handleDelete = async (taskId: string) => {
 *   await animatedDelete(taskId);
 * };
 * ```
 */
export function useAnimatedDelete() {
  const markTaskRemoving = useUIStore((s) => s.markTaskRemoving);
  const clearRemovingTask = useUIStore((s) => s.clearRemovingTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const pendingDeletes = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Cleanup on unmount to prevent memory leaks and state updates on unmounted component
  useEffect(() => {
    return () => {
      pendingDeletes.current.forEach((timer) => clearTimeout(timer));
      pendingDeletes.current.clear();
    };
  }, []);

  const animatedDelete = useCallback(
    async (taskId: string): Promise<void> => {
      // If already pending delete, skip
      if (pendingDeletes.current.has(taskId)) {
        return;
      }

      // Start exit animation
      markTaskRemoving(taskId);

      // Wait for animation, then delete
      return new Promise((resolve, reject) => {
        const timer = setTimeout(async () => {
          pendingDeletes.current.delete(taskId);
          clearRemovingTask(taskId);
          try {
            await deleteTask(taskId);
            resolve();
          } catch (error) {
            reject(error instanceof Error ? error : new Error(String(error)));
          }
        }, ANIMATION_DURATION_MS);

        pendingDeletes.current.set(taskId, timer);
      });
    },
    [markTaskRemoving, clearRemovingTask, deleteTask]
  );

  /**
   * Cancel a pending animated delete.
   * Useful for undo functionality.
   */
  const cancelAnimatedDelete = useCallback(
    (taskId: string) => {
      const timer = pendingDeletes.current.get(taskId);
      if (timer) {
        clearTimeout(timer);
        pendingDeletes.current.delete(taskId);
        clearRemovingTask(taskId);
      }
    },
    [clearRemovingTask]
  );

  return { animatedDelete, cancelAnimatedDelete };
}
