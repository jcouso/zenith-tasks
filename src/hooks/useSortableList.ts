import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import type {
  UniqueIdentifier,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  DragCancelEvent,
  Announcements,
} from '@dnd-kit/core';
import type { SortingStrategy } from '@dnd-kit/sortable';

/**
 * Parameters passed to the onReorder callback when items are reordered.
 */
export interface ReorderParams {
  /** ID of the item being dragged */
  activeId: UniqueIdentifier;
  /** ID of the item that was dropped onto */
  overId: UniqueIdentifier;
  /** Original index in the items array */
  fromIndex: number;
  /** New index in the items array */
  toIndex: number;
  /** Source container ID (for multi-container support) */
  sourceContainer?: string | undefined;
  /** Target container ID (for multi-container support) */
  targetContainer?: string | undefined;
}

/**
 * Options for the useSortableList hook.
 */
export interface UseSortableListOptions<T extends { id: UniqueIdentifier }> {
  /** Array of items with unique IDs */
  items: T[];
  /** Callback invoked when items should be reordered */
  onReorder: (params: ReorderParams) => void;
  /** Function to get a human-readable label for announcements */
  getItemLabel: (id: UniqueIdentifier) => string;
  /** Container identifier for multi-container drag support */
  containerId?: string;
  /** @dnd-kit sorting strategy (e.g., verticalListSortingStrategy) */
  strategy?: SortingStrategy;
}

/**
 * Return value from useSortableList hook.
 */
export interface UseSortableListReturn {
  /** ID of the currently dragged item, or null if not dragging */
  activeId: UniqueIdentifier | null;
  /** Whether a drag operation is in progress */
  isDragging: boolean;
  /** Handler for drag start events */
  handleDragStart: (event: DragStartEvent) => void;
  /** Handler for drag over events */
  handleDragOver: (event: DragOverEvent) => void;
  /** Handler for drag end events */
  handleDragEnd: (event: DragEndEvent) => void;
  /** Handler for drag cancel events */
  handleDragCancel: (event: DragCancelEvent) => void;
  /** Accessibility announcements configuration for DndContext */
  announcements: Announcements;
  /** Props to spread onto SortableContext */
  sortableContextProps: {
    items: UniqueIdentifier[];
    strategy?: SortingStrategy | undefined;
  };
}

/**
 * Hook providing drag and drop list functionality with accessibility announcements.
 *
 * Sparse ordering strategy:
 * When implementing onReorder, update only the moved item's `order` field.
 * Use gap-based integers (e.g., increments of 1000) so most reorders
 * only require updating one record. Periodically normalize if gaps exhaust.
 *
 * Example: items at orders [1000, 2000, 3000]
 * Moving item 3 between 1 and 2: set its order to 1500
 * Only one DB write required.
 *
 * @example
 * ```tsx
 * const {
 *   activeId,
 *   handleDragStart,
 *   handleDragEnd,
 *   handleDragCancel,
 *   announcements,
 *   sortableContextProps,
 * } = useSortableList({
 *   items: tasks,
 *   onReorder: ({ activeId, overId, fromIndex, toIndex }) => {
 *     moveTask(activeId, toIndex);
 *   },
 *   getItemLabel: (id) => tasks.find(t => t.id === id)?.title ?? 'Task',
 * });
 *
 * return (
 *   <DndContext
 *     onDragStart={handleDragStart}
 *     onDragEnd={handleDragEnd}
 *     onDragCancel={handleDragCancel}
 *     accessibility={{ announcements }}
 *   >
 *     <SortableContext {...sortableContextProps}>
 *       {items.map(item => <SortableItem key={item.id} id={item.id} />)}
 *     </SortableContext>
 *   </DndContext>
 * );
 * ```
 */
export function useSortableList<T extends { id: UniqueIdentifier }>({
  items,
  onReorder,
  getItemLabel,
  containerId,
  strategy,
}: UseSortableListOptions<T>): UseSortableListReturn {
  // Only activeId in state to minimize re-renders during drag
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

  // Refs for transient values that don't need re-renders
  const overIdRef = useRef<UniqueIdentifier | null>(null);
  const itemsRef = useRef(items);

  // Sync items ref in an effect to satisfy React strict mode
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id);
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    // Only update ref, no state update to avoid re-renders during drag
    overIdRef.current = event.over?.id ?? null;
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      // Guard: if no valid drop target, treat as cancel
      if (!over?.id) {
        setActiveId(null);
        overIdRef.current = null;
        return;
      }

      const currentItems = itemsRef.current;
      const fromIndex = currentItems.findIndex((item) => item.id === active.id);
      const toIndex = currentItems.findIndex((item) => item.id === over.id);

      // Guard: if either index not found, treat as cancel
      if (fromIndex === -1 || toIndex === -1) {
        setActiveId(null);
        overIdRef.current = null;
        return;
      }

      // Only call onReorder if position actually changed
      if (fromIndex !== toIndex) {
        onReorder({
          activeId: active.id,
          overId: over.id,
          fromIndex,
          toIndex,
          sourceContainer: containerId,
          targetContainer: containerId,
        });
      }

      setActiveId(null);
      overIdRef.current = null;
    },
    [onReorder, containerId]
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
    overIdRef.current = null;
  }, []);

  // Memoized announcements for accessibility
  const announcements: Announcements = useMemo(
    () => ({
      onDragStart({ active }) {
        const label = getItemLabel(active.id);
        return `Picked up ${label}. Use arrow keys to move, space to drop.`;
      },
      onDragOver({ active, over }) {
        if (!over) return;
        const activeLabel = getItemLabel(active.id);
        const overLabel = getItemLabel(over.id);
        const currentItems = itemsRef.current;
        const overIndex = currentItems.findIndex((item) => item.id === over.id);
        const position = String(overIndex + 1); // 1-based for users
        return `${activeLabel} is over ${overLabel} at position ${position}.`;
      },
      onDragEnd({ active, over }) {
        const activeLabel = getItemLabel(active.id);
        if (!over) {
          return `${activeLabel} was dropped outside a valid area. Drag cancelled.`;
        }
        const currentItems = itemsRef.current;
        const toIndex = currentItems.findIndex((item) => item.id === over.id);
        const position = String(toIndex + 1);
        return `${activeLabel} was dropped at position ${position}.`;
      },
      onDragCancel({ active }) {
        const label = getItemLabel(active.id);
        return `Dragging ${label} was cancelled.`;
      },
    }),
    [getItemLabel]
  );

  const sortableContextProps = useMemo(
    () => ({
      items: items.map((item) => item.id),
      strategy,
    }),
    [items, strategy]
  );

  return {
    activeId,
    isDragging: activeId !== null,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
    announcements,
    sortableContextProps,
  };
}

/**
 * Re-export arrayMove from @dnd-kit/sortable for convenience.
 * Use this to optimistically update your items array before persisting.
 */
export { arrayMove } from '@dnd-kit/sortable';
