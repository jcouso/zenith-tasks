// src/components/task/SortableSubtaskItem.tsx
import { memo, type CSSProperties, type KeyboardEvent } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { Subtask } from '@/types';
import type { SubtaskDraggableData } from '@/types/dnd';

export interface SortableSubtaskItemProps {
  /** The subtask to display */
  subtask: Subtask;
  /** ID of the parent task */
  parentTaskId: string;
  /** Current index of this subtask in the list */
  index: number;
  /** Total number of subtasks */
  total: number;
  /** Whether this subtask can be dragged */
  disabled?: boolean;
  /** Callback when subtask completion is toggled */
  onToggle: (subtaskId: string, completed: boolean) => void;
  /** Callback for keyboard-based reorder (Shift+Arrow) */
  onKeyboardReorder?: (fromIndex: number, toIndex: number) => void;
  /** Children to render inside the sortable wrapper */
  children?: React.ReactNode;
}

/**
 * SortableSubtaskItem wraps subtask content with drag-and-drop sortable behavior.
 *
 * Design decisions:
 * - Uses a dedicated drag handle (grip icon) so clicks on subtask don't trigger drag
 * - setActivatorNodeRef on the drag handle only, keeping checkbox/content interactive
 * - Keyboard reorder (Shift+Arrow) only activates when focus is on drag handle
 * - Transform-based animations for 60fps performance
 * - Respects prefers-reduced-motion system setting
 * - Visual feedback during drag: reduced opacity, shadow, z-index elevation
 */
export const SortableSubtaskItem = memo(function SortableSubtaskItem({
  subtask,
  parentTaskId,
  index,
  total,
  disabled = false,
  onToggle,
  onKeyboardReorder,
  children,
}: SortableSubtaskItemProps) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: subtask.id,
    disabled,
    data: {
      type: 'subtask',
      subtaskId: subtask.id,
      parentTaskId,
    } as SubtaskDraggableData,
  });

  // GPU-accelerated transform styles
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: prefersReducedMotion ? 'none' : transition,
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    // Only handle Shift+Arrow for keyboard reordering
    if (!e.shiftKey || !onKeyboardReorder) return;

    if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      onKeyboardReorder(index, index - 1);
    } else if (e.key === 'ArrowDown' && index < total - 1) {
      e.preventDefault();
      onKeyboardReorder(index, index + 1);
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onToggle(subtask.id, e.target.checked);
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    // Prevent click from bubbling to parent
    e.stopPropagation();
  };

  const itemId = `subtask-${subtask.id}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-dragging={isDragging || undefined}
      data-testid={`sortable-subtask-item-${subtask.id}`}
      className={cn(
        'flex items-center gap-2 group',
        isDragging && 'opacity-50 shadow-lg z-10 relative'
      )}
    >
      {/* Drag handle - only visible/interactive when not disabled */}
      {!disabled && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          onKeyDown={handleKeyDown}
          aria-label={`Drag to reorder subtask: ${subtask.title}`}
          aria-describedby={`${itemId}-drag-instructions`}
          data-testid={`subtask-drag-handle-${subtask.id}`}
          className={cn(
            'flex items-center justify-center shrink-0',
            'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300',
            // Touch target (44x44 minimum per a11y guidelines)
            'min-h-[32px] min-w-[32px]',
            // Cursor states
            'cursor-grab active:cursor-grabbing',
            // Focus styles
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1',
            'rounded',
            // Initially hidden, show on group hover
            'opacity-0 group-hover:opacity-100 transition-opacity duration-150',
            'focus:opacity-100'
          )}
        >
          <GripVertical className="h-3 w-3" aria-hidden="true" />
        </button>
      )}

      {/* Screen reader instructions for drag handle */}
      <span id={`${itemId}-drag-instructions`} className="sr-only">
        Press space to pick up. Use arrow keys to move. Press space to drop. Or hold Shift and press
        arrow keys to reorder.
      </span>

      {/* Checkbox for completion */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div onClick={handleCheckboxClick} className="shrink-0">
        <input
          type="checkbox"
          checked={subtask.completed}
          onChange={handleCheckboxChange}
          aria-label={`Mark "${subtask.title}" as ${subtask.completed ? 'incomplete' : 'complete'}`}
          className="h-4 w-4 rounded border-gray-300"
        />
      </div>

      {/* Subtask content */}
      <div className="flex-1 min-w-0">
        {children ?? (
          <span
            className={cn(
              'text-sm truncate block',
              subtask.completed && 'line-through text-content-muted'
            )}
            title={subtask.title}
          >
            {subtask.title}
          </span>
        )}
      </div>
    </div>
  );
});

SortableSubtaskItem.displayName = 'SortableSubtaskItem';
