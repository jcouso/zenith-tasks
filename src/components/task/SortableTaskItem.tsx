// src/components/task/SortableTaskItem.tsx
import { memo, type CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/cn';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { Task } from '@/types';
import type { TaskDraggableData } from '@/types/dnd';

export interface SortableTaskItemProps {
  /** The task to display */
  task: Task;
  /** Whether this item is currently selected (keyboard navigation) */
  isSelected: boolean;
  /** Tab index for keyboard navigation (controlled by parent via roving tabindex) */
  tabIndex: number;
  /** Unique ID for aria-activedescendant reference */
  id: string;
  /** Callback when the row is clicked (opens detail panel) */
  onClick?: (taskId: string) => void;
  /** Callback when the item receives focus */
  onFocus?: () => void;
  /** Whether this task is being dragged */
  isDragDisabled?: boolean;
  /** Children to render inside the sortable wrapper */
  children: React.ReactNode;
}

/**
 * SortableTaskItem wraps a TaskItem with drag-and-drop sortable behavior.
 *
 * Design decisions:
 * - Uses a dedicated drag handle (grip icon) so clicks on the task don't trigger drag
 * - setActivatorNodeRef on the drag handle only, keeping other elements interactive
 * - Transform-based animations for 60fps performance
 * - Respects prefers-reduced-motion system setting
 * - Visual feedback during drag: reduced opacity, shadow, z-index elevation
 *
 * @example
 * ```tsx
 * <SortableTaskItem
 *   task={task}
 *   isSelected={selectedId === task.id}
 *   tabIndex={selectedId === task.id ? 0 : -1}
 *   id={`task-${task.id}`}
 *   onClick={handleOpenDetail}
 * >
 *   <TaskItem task={task} ... />
 * </SortableTaskItem>
 * ```
 */
export const SortableTaskItem = memo(function SortableTaskItem({
  task,
  isSelected,
  tabIndex,
  id,
  onClick,
  onFocus,
  isDragDisabled = false,
  children,
}: SortableTaskItemProps) {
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
    id: task.id,
    disabled: isDragDisabled,
    data: {
      type: 'task',
      taskId: task.id,
      currentStatus: task.status,
    } as TaskDraggableData,
  });

  // GPU-accelerated transform styles
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: prefersReducedMotion ? 'none' : transition,
  };

  const handleRowClick = () => {
    onClick?.(task.id);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.(task.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      id={id}
      role="option"
      aria-selected={isSelected}
      tabIndex={tabIndex}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      data-selected={isSelected || undefined}
      data-dragging={isDragging || undefined}
      className={cn(
        // Base layout
        'flex items-center gap-1',
        // Dragging state visual feedback
        isDragging && 'opacity-50 shadow-lg z-10 relative'
      )}
    >
      {/* Drag handle - only this element receives drag listeners */}
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        aria-describedby={`${id}-drag-instructions`}
        className={cn(
          // Base styles
          'flex items-center justify-center shrink-0',
          'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300',
          // Touch target (44x44 minimum per a11y guidelines)
          'min-h-[44px] min-w-[44px] -ml-2',
          // Cursor states
          'cursor-grab active:cursor-grabbing',
          // Focus styles
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
          'rounded',
          // Disabled state
          isDragDisabled && 'opacity-30 cursor-not-allowed'
        )}
        disabled={isDragDisabled}
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Screen reader instructions for drag handle */}
      <span id={`${id}-drag-instructions`} className="sr-only">
        Press space to pick up. Use arrow keys to move. Press space to drop.
      </span>

      {/* Task content - remains fully interactive */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
});

SortableTaskItem.displayName = 'SortableTaskItem';
