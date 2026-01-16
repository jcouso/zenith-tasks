// src/hooks/useTaskListKeyboard.ts
import { useCallback } from 'react';
import { useDragMode } from '@/components/dnd';
import type { Task } from '@/types';

export interface UseTaskListKeyboardOptions {
  /** Array of tasks currently displayed in the list */
  tasks: Task[];
  /** Currently selected task ID (null if no selection) */
  selectedTaskId: string | null;
  /** Callback to update the selected task */
  onTaskSelect: (taskId: string | null) => void;
  /** Whether keyboard navigation is enabled (default: true) */
  enabled?: boolean;
}

export interface UseTaskListKeyboardResult {
  /** Key down handler to attach to the list container */
  handleKeyDown: (e: React.KeyboardEvent) => void;
}

/**
 * Checks if the event target is an interactive element where we should ignore navigation.
 */
function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }

  // Check for contentEditable - use both property and attribute for JSDOM compatibility
  if (target.isContentEditable || target.contentEditable === 'true') {
    return true;
  }

  return false;
}

/**
 * Hook for keyboard navigation within a task list.
 *
 * Handles j/k and arrow keys for moving selection up/down.
 * Navigation stops at list boundaries (no wrapping).
 *
 * The hook ignores keyboard events when:
 * - The list is not enabled
 * - A drag operation is in progress (to allow arrow keys to control drag)
 * - The event target is an input, textarea, select, or contentEditable element
 *
 * @example
 * ```tsx
 * const { handleKeyDown } = useTaskListKeyboard({
 *   tasks,
 *   selectedTaskId,
 *   onTaskSelect: setSelectedTaskId,
 * });
 *
 * return (
 *   <ul tabIndex={0} onKeyDown={handleKeyDown}>
 *     {tasks.map(task => <TaskItem key={task.id} ... />)}
 *   </ul>
 * );
 * ```
 */
export function useTaskListKeyboard({
  tasks,
  selectedTaskId,
  onTaskSelect,
  enabled = true,
}: UseTaskListKeyboardOptions): UseTaskListKeyboardResult {
  // Get drag mode state - returns default (isDragging: false) if not within DndProvider
  // since useDragMode uses useContext with a default value
  const { isDragging } = useDragMode();

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Bail if disabled or no tasks
      if (!enabled || tasks.length === 0) return;

      // Suspend keyboard navigation during drag operations
      // This allows arrow keys to control the drag position instead
      if (isDragging) return;

      // Ignore events from interactive elements
      if (isInteractiveElement(e.target)) return;

      const key = e.key;

      // Only handle navigation keys
      if (key !== 'j' && key !== 'k' && key !== 'ArrowDown' && key !== 'ArrowUp') {
        return;
      }

      e.preventDefault();

      const isDown = key === 'j' || key === 'ArrowDown';

      // Find current index (-1 if not found or no selection)
      const currentIndex = selectedTaskId ? tasks.findIndex((t) => t.id === selectedTaskId) : -1;

      let nextIndex: number;

      if (currentIndex === -1) {
        // No valid selection: select first item for down, last item for up
        nextIndex = isDown ? 0 : tasks.length - 1;
      } else if (isDown) {
        // Move down (stop at boundary)
        nextIndex = Math.min(currentIndex + 1, tasks.length - 1);
      } else {
        // Move up (stop at boundary)
        nextIndex = Math.max(currentIndex - 1, 0);
      }

      const nextTask = tasks[nextIndex];
      if (nextTask && nextTask.id !== selectedTaskId) {
        onTaskSelect(nextTask.id);
      }
    },
    [tasks, selectedTaskId, onTaskSelect, enabled, isDragging]
  );

  return { handleKeyDown };
}
