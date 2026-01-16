import { useState, useCallback, createContext, useContext, useMemo } from 'react';
import {
  DndContext as DndKitContext,
  DragOverlay as DndKitDragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragCancelEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { DndProviderProps, DragPayload } from '@/types/dnd';
import { DragPreviewWrapper } from './DragPreviewWrapper';

/**
 * Context value for drag mode state.
 * Components can use this to suspend certain behaviors during drag (e.g., keyboard navigation).
 */
interface DragModeContextValue {
  /** Whether a drag operation is currently in progress */
  isDragging: boolean;
  /** The ID of the currently dragged item, or null if not dragging */
  activeId: string | null;
}

const DragModeContext = createContext<DragModeContextValue>({
  isDragging: false,
  activeId: null,
});

/**
 * Hook to check if a drag operation is in progress.
 * Use this to suspend behaviors like keyboard navigation during drag.
 *
 * @example
 * ```tsx
 * const { isDragging } = useDragMode();
 * if (isDragging) return; // Skip keyboard handler during drag
 * ```
 */
export function useDragMode(): DragModeContextValue {
  return useContext(DragModeContext);
}

/**
 * DndProvider wraps drag-enabled surfaces with @dnd-kit context.
 *
 * Design decisions:
 * - Named DndProvider (not DndContext) to avoid collision with @dnd-kit exports
 * - Scoped to wrap specific drag surfaces, NOT the entire app
 * - Uses PointerSensor with 8px threshold to prevent click-drag confusion
 * - KeyboardSensor configured with sortableKeyboardCoordinates
 * - Accepts renderOverlay callback for generic overlay rendering
 * - Provides DragModeContext to signal drag state to child components
 */
export function DndProvider({
  children,
  onDragStart,
  onDragEnd,
  onDragCancel,
  renderOverlay,
}: DndProviderProps) {
  const [activePayload, setActivePayload] = useState<DragPayload | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Prevents accidental drags, allows click through
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const payload = event.active.data.current as DragPayload | undefined;
      if (payload) {
        setActivePayload(payload);
        onDragStart?.(payload);
      }
    },
    [onDragStart]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const payload = event.active.data.current as DragPayload | undefined;
      if (payload) {
        const overId = event.over?.id ?? null;
        onDragEnd?.(payload, overId ? String(overId) : null);
      }
      setActivePayload(null);
    },
    [onDragEnd]
  );

  const handleDragCancel = useCallback(
    (_event: DragCancelEvent) => {
      onDragCancel?.();
      setActivePayload(null);
    },
    [onDragCancel]
  );

  // Memoize context value to prevent unnecessary re-renders
  const dragModeValue = useMemo<DragModeContextValue>(
    () => ({
      isDragging: activePayload !== null,
      activeId: activePayload?.id ?? null,
    }),
    [activePayload]
  );

  return (
    <DndKitContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <DragModeContext.Provider value={dragModeValue}>{children}</DragModeContext.Provider>
      <DndKitDragOverlay dropAnimation={null}>
        {activePayload && renderOverlay ? (
          <DragPreviewWrapper>{renderOverlay(activePayload)}</DragPreviewWrapper>
        ) : null}
      </DndKitDragOverlay>
    </DndKitContext>
  );
}
