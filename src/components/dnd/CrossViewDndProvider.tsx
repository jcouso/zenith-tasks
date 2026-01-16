// src/components/dnd/CrossViewDndProvider.tsx

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  DndContext as DndKitContext,
  DragOverlay as DndKitDragOverlay,
  closestCenter,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useCrossViewDrag, type CrossViewDragState } from '@/hooks/useCrossViewDrag';
import type { TaskStatus } from '@/types/task';

/**
 * Context value for cross-view drag state.
 * Components can use this to react to drag operations.
 */
export interface CrossViewDragContextValue {
  /** Current drag state */
  state: CrossViewDragState;
  /** List of valid drop targets for the current drag */
  validTargets: TaskStatus[];
  /** Check if a given status is a valid drop target */
  isValidDropTarget: (status: TaskStatus) => boolean;
}

const CrossViewDragContext = createContext<CrossViewDragContextValue>({
  state: {
    isDragging: false,
    draggedTaskId: null,
    draggedTaskStatus: null,
    activeDropTarget: null,
  },
  validTargets: [],
  isValidDropTarget: () => false,
});

/**
 * Hook to access cross-view drag state.
 * Use this in sidebar items to determine visual feedback.
 *
 * @example
 * ```tsx
 * const { state, isValidDropTarget } = useCrossViewDragContext();
 * const showHighlight = state.isDragging && isValidDropTarget('today');
 * ```
 */
export function useCrossViewDragContext(): CrossViewDragContextValue {
  return useContext(CrossViewDragContext);
}

export interface CrossViewDndProviderProps {
  children: ReactNode;
  /** Optional render function for drag overlay */
  renderOverlay?: (taskId: string | null) => ReactNode;
}

/**
 * Custom collision detection that prefers sidebar drop targets.
 * Combines pointerWithin (for precision) with closestCenter (for fallback).
 */
const customCollisionDetection: CollisionDetection = (args) => {
  // First check for pointer-within collisions (sidebar targets)
  const pointerCollisions = pointerWithin(args);

  // If we have sidebar collisions, prefer those
  const sidebarCollisions = pointerCollisions.filter(
    (collision) => typeof collision.id === 'string' && collision.id.startsWith('sidebar:')
  );

  if (sidebarCollisions.length > 0) {
    return sidebarCollisions;
  }

  // Fall back to closest center for task reordering
  return closestCenter(args);
};

/**
 * CrossViewDndProvider wraps the entire layout to enable dragging tasks
 * between different views via the sidebar.
 *
 * This provider should wrap components that include both:
 * - The task list (where tasks are dragged from)
 * - The sidebar (where tasks can be dropped)
 *
 * Features:
 * - Enables dragging tasks from task list to sidebar navigation items
 * - Provides drag state context to children for visual feedback
 * - Custom collision detection that prefers sidebar targets
 * - Supports both cross-view drops and within-list reordering
 *
 * @example
 * ```tsx
 * <CrossViewDndProvider renderOverlay={(taskId) => <TaskDragPreview taskId={taskId} />}>
 *   <Sidebar />
 *   <TaskList />
 * </CrossViewDndProvider>
 * ```
 */
export function CrossViewDndProvider({ children, renderOverlay }: CrossViewDndProviderProps) {
  const { state, validTargets, handlers, isValidDropTarget } = useCrossViewDrag();

  // Wrap the async handleDragEnd to satisfy DndContext's expected signature
  const handleDragEndSync = (event: Parameters<typeof handlers.handleDragEnd>[0]) => {
    void handlers.handleDragEnd(event);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Prevents accidental drags
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo<CrossViewDragContextValue>(
    () => ({
      state,
      validTargets,
      isValidDropTarget,
    }),
    [state, validTargets, isValidDropTarget]
  );

  return (
    <DndKitContext
      sensors={sensors}
      collisionDetection={customCollisionDetection}
      onDragStart={handlers.handleDragStart}
      onDragOver={handlers.handleDragOver}
      onDragEnd={handleDragEndSync}
      onDragCancel={handlers.handleDragCancel}
      accessibility={{
        announcements: {
          onDragStart() {
            return `Picked up task. Drag to a sidebar item to move it, or to another task to reorder.`;
          },
          onDragOver({ over }) {
            if (!over) return 'Not over a drop target';
            if (typeof over.id === 'string' && over.id.startsWith('sidebar:')) {
              const status = over.id.replace('sidebar:', '');
              return `Over ${status} view. Release to move task here.`;
            }
            return 'Over task list. Release to reorder.';
          },
          onDragEnd({ over }) {
            if (!over) return 'Task dropped outside a valid area. No changes made.';
            if (typeof over.id === 'string' && over.id.startsWith('sidebar:')) {
              const status = over.id.replace('sidebar:', '');
              return `Task moved to ${status} view.`;
            }
            return 'Task reordered.';
          },
          onDragCancel() {
            return 'Drag cancelled. No changes made.';
          },
        },
        screenReaderInstructions: {
          draggable:
            'Press space to pick up. Use arrow keys to move between targets. Press space to drop.',
        },
      }}
    >
      <CrossViewDragContext.Provider value={contextValue}>{children}</CrossViewDragContext.Provider>
      <DndKitDragOverlay dropAnimation={null}>
        {state.isDragging && renderOverlay ? renderOverlay(state.draggedTaskId) : null}
      </DndKitDragOverlay>
    </DndKitContext>
  );
}

CrossViewDndProvider.displayName = 'CrossViewDndProvider';
