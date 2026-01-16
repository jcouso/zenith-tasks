import type { ReactNode, CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { UniqueIdentifier, DraggableSyntheticListeners } from '@dnd-kit/core';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

/**
 * Props passed to the render function for customizing sortable item rendering.
 */
export interface SortableItemRenderProps {
  /** Attributes to spread on the draggable element (role, tabIndex, etc.) */
  attributes: ReturnType<typeof useSortable>['attributes'];
  /** Event listeners for drag interactions */
  listeners: DraggableSyntheticListeners;
  /** Ref callback to attach to the draggable element */
  setNodeRef: (node: HTMLElement | null) => void;
  /** Inline styles for transform and transition */
  style: CSSProperties;
  /** Whether this item is currently being dragged */
  isDragging: boolean;
  /** Whether another item is over this item */
  isOver: boolean;
}

interface SortableItemProps {
  /** Unique identifier for this sortable item */
  id: UniqueIdentifier;
  /** Render function receiving drag state and handlers */
  children: (props: SortableItemRenderProps) => ReactNode;
  /** Whether this item is disabled from being dragged */
  disabled?: boolean;
}

/**
 * Wrapper component that provides sortable drag behavior to its children.
 *
 * Uses render props pattern to allow full customization of the draggable element
 * while handling the drag mechanics internally.
 *
 * Design decisions:
 * - Uses @dnd-kit's useSortable hook per-item (respects Rules of Hooks)
 * - Transform-based animations for 60fps performance
 * - Automatically respects prefers-reduced-motion system setting
 * - Passes all necessary props via render function for flexibility
 *
 * @example
 * ```tsx
 * <SortableItem id={task.id}>
 *   {({ attributes, listeners, setNodeRef, style, isDragging }) => (
 *     <div
 *       ref={setNodeRef}
 *       style={style}
 *       {...attributes}
 *       className={isDragging ? 'opacity-50' : ''}
 *     >
 *       <DragHandle {...listeners} />
 *       <span>{task.title}</span>
 *     </div>
 *   )}
 * </SortableItem>
 * ```
 */
export function SortableItem({ id, children, disabled = false }: SortableItemProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id, disabled });

  // Use CSS.Transform for GPU-accelerated transforms (translate3d)
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: prefersReducedMotion ? 'none' : transition,
    // Reduced opacity provides visual feedback during drag
    opacity: isDragging ? 0.5 : 1,
  };

  return children({
    attributes,
    listeners,
    setNodeRef,
    style,
    isDragging,
    isOver,
  });
}
