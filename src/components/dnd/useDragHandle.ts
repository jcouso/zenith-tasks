import { useSortable } from '@dnd-kit/sortable';
import type { DragType, DragPayload } from '@/types/dnd';

/**
 * Hook that provides drag handle props for sortable items.
 *
 * Design decisions:
 * - Returns props to spread on the drag handle element, NOT the entire item
 * - This ensures keyboard drag (Enter/Space) only activates when handle is focused
 * - Prevents conflicts with app keyboard shortcuts (j/k navigation, etc.)
 */
export function useDragHandle(id: string, type: DragType, containerId?: string) {
  const { attributes, listeners, setNodeRef, isDragging, transform, transition } = useSortable({
    id,
    data: { id, type, containerId } as DragPayload,
  });

  return {
    /**
     * Props to spread on the drag handle element.
     * Includes ref, ARIA attributes, and event listeners.
     */
    dragHandleProps: {
      ref: setNodeRef,
      ...attributes,
      ...listeners,
    },
    /** Whether this item is currently being dragged */
    isDragging,
    /** CSS transform for the sortable item */
    transform,
    /** CSS transition for the sortable item */
    transition,
  };
}
