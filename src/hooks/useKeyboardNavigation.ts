// src/hooks/useKeyboardNavigation.ts

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useUIStore } from '@/stores/uiStore';

/**
 * Options for the keyboard navigation hook.
 */
export interface UseKeyboardNavigationOptions {
  /** Array of task IDs currently displayed in the list (in order) */
  taskIds: string[];
}

/**
 * Return value from the keyboard navigation hook.
 */
export interface UseKeyboardNavigationResult {
  /** Currently selected task ID (null if no selection) */
  selectedTaskId: string | null;
  /** Current selection index in the taskIds array (-1 if not found) */
  selectedIndex: number;
  /** Move selection to the next item (down) */
  navigateDown: () => void;
  /** Move selection to the previous item (up) */
  navigateUp: () => void;
  /** Select a specific task by ID */
  selectTask: (taskId: string | null) => void;
  /** Clear the current selection */
  clearSelection: () => void;
  /** Register a task element for scroll management */
  registerElement: (taskId: string, element: HTMLElement | null) => void;
}

/**
 * Hook for managing keyboard navigation state and scroll behavior.
 *
 * This hook provides:
 * - Selection state from the UI store (single source of truth)
 * - Derived index from the taskIds array
 * - Navigation callbacks for j/k movement
 * - Element registry for scroll-into-view behavior
 * - Automatic selection reset when selected task is removed from list
 *
 * The hook does NOT install keyboard listeners - use useListKeyboardShortcuts for that.
 *
 * @example
 * ```tsx
 * function TaskList({ tasks }) {
 *   const taskIds = useMemo(() => tasks.map(t => t.id), [tasks]);
 *   const navigation = useKeyboardNavigation({ taskIds });
 *
 *   return (
 *     <div role="listbox" aria-activedescendant={navigation.selectedTaskId}>
 *       {tasks.map((task) => (
 *         <TaskItem
 *           key={task.id}
 *           isSelected={task.id === navigation.selectedTaskId}
 *           ref={(el) => navigation.registerElement(task.id, el)}
 *         />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useKeyboardNavigation({
  taskIds,
}: UseKeyboardNavigationOptions): UseKeyboardNavigationResult {
  // Get selection state from UI store (single source of truth)
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const clearSelectionAction = useUIStore((state) => state.clearSelection);

  // Element registry for scroll management
  const elementRegistry = useRef<Map<string, HTMLElement>>(new Map());

  // Derive the current index from taskIds and selectedTaskId
  const selectedIndex = selectedTaskId ? taskIds.indexOf(selectedTaskId) : -1;

  // Handle list changes - clear selection if selected task is no longer in the list
  useEffect(() => {
    if (selectedTaskId && taskIds.length > 0 && !taskIds.includes(selectedTaskId)) {
      // Selected task was removed from the list, clear selection
      clearSelectionAction();
    }
  }, [taskIds, selectedTaskId, clearSelectionAction]);

  /**
   * Navigate to the next item (down).
   * - If no selection, select the first item
   * - If at the last item, stay there (no wrap)
   */
  const navigateDown = useCallback(() => {
    if (taskIds.length === 0) return;

    if (selectedIndex === -1) {
      // No valid selection, select first item
      const firstId = taskIds[0];
      if (firstId) setSelectedTaskId(firstId);
    } else if (selectedIndex < taskIds.length - 1) {
      // Move to next item
      const nextId = taskIds[selectedIndex + 1];
      if (nextId) setSelectedTaskId(nextId);
    }
    // At the end, do nothing (no wrap)
  }, [taskIds, selectedIndex, setSelectedTaskId]);

  /**
   * Navigate to the previous item (up).
   * - If no selection, select the last item
   * - If at the first item, stay there (no wrap)
   */
  const navigateUp = useCallback(() => {
    if (taskIds.length === 0) return;

    if (selectedIndex === -1) {
      // No valid selection, select last item
      const lastId = taskIds[taskIds.length - 1];
      if (lastId) setSelectedTaskId(lastId);
    } else if (selectedIndex > 0) {
      // Move to previous item
      const prevId = taskIds[selectedIndex - 1];
      if (prevId) setSelectedTaskId(prevId);
    }
    // At the start, do nothing (no wrap)
  }, [taskIds, selectedIndex, setSelectedTaskId]);

  /**
   * Select a specific task by ID.
   */
  const selectTask = useCallback(
    (taskId: string | null) => {
      setSelectedTaskId(taskId);
    },
    [setSelectedTaskId]
  );

  /**
   * Clear the current selection.
   */
  const clearSelection = useCallback(() => {
    clearSelectionAction();
  }, [clearSelectionAction]);

  /**
   * Register or unregister a task element for scroll management.
   */
  const registerElement = useCallback((taskId: string, element: HTMLElement | null) => {
    if (element) {
      elementRegistry.current.set(taskId, element);
    } else {
      elementRegistry.current.delete(taskId);
    }
  }, []);

  // Scroll selected element into view when selection changes
  // useLayoutEffect ensures DOM is updated before scrolling
  useLayoutEffect(() => {
    if (!selectedTaskId) return;

    const element = elementRegistry.current.get(selectedTaskId);
    if (element) {
      element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedTaskId]);

  return {
    selectedTaskId,
    selectedIndex,
    navigateDown,
    navigateUp,
    selectTask,
    clearSelection,
    registerElement,
  };
}
