// src/hooks/useCrossViewDrag.ts

import { useState, useRef, useCallback, useMemo } from 'react';
import type {
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  DragCancelEvent,
  UniqueIdentifier,
} from '@dnd-kit/core';
import { useTaskStore } from '@/stores/taskStore';
import {
  isSidebarDroppable,
  isTaskDraggable,
  SIDEBAR_DROPPABLE_TARGETS,
  type TaskDraggableData,
} from '@/types/dnd';
import type { TaskStatus } from '@/types/task';

/**
 * Internal state for cross-view drag operations.
 */
export interface CrossViewDragState {
  /** Whether a drag operation is currently in progress */
  isDragging: boolean;
  /** ID of the task being dragged, or null if not dragging a task */
  draggedTaskId: string | null;
  /** Current status of the task being dragged, for valid target computation */
  draggedTaskStatus: TaskStatus | null;
  /** Status of the sidebar target currently being hovered over, or null */
  activeDropTarget: TaskStatus | null;
}

/**
 * Initial state for drag operations.
 */
const initialState: CrossViewDragState = {
  isDragging: false,
  draggedTaskId: null,
  draggedTaskStatus: null,
  activeDropTarget: null,
};

/**
 * Return value from useCrossViewDrag hook.
 */
export interface UseCrossViewDragReturn {
  /** Current drag state */
  state: CrossViewDragState;
  /** List of valid drop targets for the current drag (excludes current status) */
  validTargets: TaskStatus[];
  /** DnD event handlers to wire to DndContext */
  handlers: {
    handleDragStart: (event: DragStartEvent) => void;
    handleDragOver: (event: DragOverEvent) => void;
    handleDragEnd: (event: DragEndEvent) => Promise<void>;
    handleDragCancel: (event: DragCancelEvent) => void;
  };
  /** Check if a given status is a valid drop target for the current drag */
  isValidDropTarget: (status: TaskStatus) => boolean;
}

/**
 * Hook for managing cross-view drag and drop operations.
 *
 * This hook handles dragging tasks from the task list to sidebar navigation items,
 * allowing users to quickly move tasks between views (Inbox, Today, Upcoming, Someday).
 *
 * Key features:
 * - Type-safe drag data with TaskDraggableData
 * - Valid targets computed based on task's current status
 * - Completed/archived tasks are not draggable
 * - Performance optimized with refs for fast-changing values
 * - Proper error handling with state reset
 *
 * @example
 * ```tsx
 * const { state, handlers, isValidDropTarget } = useCrossViewDrag();
 *
 * return (
 *   <DndContext
 *     onDragStart={handlers.handleDragStart}
 *     onDragOver={handlers.handleDragOver}
 *     onDragEnd={handlers.handleDragEnd}
 *     onDragCancel={handlers.handleDragCancel}
 *   >
 *     {children}
 *   </DndContext>
 * );
 * ```
 */
export function useCrossViewDrag(): UseCrossViewDragReturn {
  const [state, setState] = useState<CrossViewDragState>(initialState);
  const moveTaskToStatus = useTaskStore((s) => s.moveTaskToStatus);

  // Ref to track last over ID and prevent unnecessary state updates
  const lastOverIdRef = useRef<UniqueIdentifier | null>(null);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const data = event.active.data.current;

    // Only handle task draggables with proper data
    if (!isTaskDraggable(data)) return;

    // Don't allow dragging completed or archived tasks
    if (data.currentStatus === 'done' || data.currentStatus === 'archived') return;

    setState({
      isDragging: true,
      draggedTaskId: data.taskId,
      draggedTaskStatus: data.currentStatus,
      activeDropTarget: null,
    });
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const overId = event.over?.id ?? null;

    // Skip update if over ID hasn't changed (performance optimization)
    if (overId === lastOverIdRef.current) return;
    lastOverIdRef.current = overId;

    // No drop target
    if (!overId || !event.over?.data.current) {
      setState((s) => (s.activeDropTarget !== null ? { ...s, activeDropTarget: null } : s));
      return;
    }

    // Check if hovering over a sidebar droppable
    if (isSidebarDroppable(overId, event.over.data.current)) {
      const targetStatus = event.over.data.current.targetStatus;
      setState((s) =>
        s.activeDropTarget !== targetStatus ? { ...s, activeDropTarget: targetStatus } : s
      );
    } else {
      // Hovering over something else (like another task for reordering)
      setState((s) => (s.activeDropTarget !== null ? { ...s, activeDropTarget: null } : s));
    }
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      const activeData = active.data.current as TaskDraggableData | undefined;

      try {
        // Guard: no valid drop target or not a task drag
        if (!over || !isTaskDraggable(activeData)) return;

        // Check if dropped on a sidebar target
        if (isSidebarDroppable(over.id, over.data.current)) {
          const targetStatus = over.data.current.targetStatus;

          // Only move if target is different from current status
          if (activeData.currentStatus !== targetStatus) {
            await moveTaskToStatus(activeData.taskId, targetStatus);
          }
        }
        // If not a sidebar drop, SortableTaskList will handle reordering
      } catch (error) {
        console.error('Failed to move task:', error);
        // Could add toast notification here
      } finally {
        // Always reset state, even on error
        setState(initialState);
        lastOverIdRef.current = null;
      }
    },
    [moveTaskToStatus]
  );

  const handleDragCancel = useCallback((_event: DragCancelEvent) => {
    setState(initialState);
    lastOverIdRef.current = null;
  }, []);

  // Compute valid targets based on dragged task's current status
  const validTargets = useMemo(() => {
    if (!state.draggedTaskStatus) return [];
    return SIDEBAR_DROPPABLE_TARGETS.filter((t) => t !== state.draggedTaskStatus);
  }, [state.draggedTaskStatus]);

  // Helper to check if a status is a valid drop target
  const isValidDropTarget = useCallback(
    (status: TaskStatus) => {
      return validTargets.includes(status);
    },
    [validTargets]
  );

  return {
    state,
    validTargets,
    handlers: {
      handleDragStart,
      handleDragOver,
      handleDragEnd,
      handleDragCancel,
    },
    isValidDropTarget,
  };
}
