import { memo, useCallback } from 'react';
import { cn } from '../../lib/cn';
import { Checkbox } from '../ui/Checkbox';
import { TaskPriority } from './TaskPriority';
import { TaskDueDate } from './TaskDueDate';
import { TaskTags } from './TaskTags';
import { isTaskOverdue } from '../../lib/utils/dates';
import type { Task } from '../../types/task';

export interface TaskItemProps {
  /** The task to display */
  task: Task;
  /** Whether this item is currently selected (keyboard navigation) */
  isSelected: boolean;
  /** Tab index for keyboard navigation (controlled by parent via roving tabindex) */
  tabIndex: number;
  /** Unique ID for aria-activedescendant reference */
  id: string;
  /** Callback when the completion checkbox is toggled */
  onToggleComplete: (taskId: string, completed: boolean) => void;
  /** Callback when the row is clicked (opens detail panel) */
  onClick?: (taskId: string) => void;
  /** Callback when the item receives focus */
  onFocus?: () => void;
  /** Additional CSS classes */
  className?: string;
  /** Whether this item is newly created (triggers enter animation) */
  isEntering?: boolean;
  /** Whether this item is being removed (triggers exit animation) */
  isExiting?: boolean;
}

/**
 * TaskItem displays a single task in the task list.
 *
 * Features:
 * - Displays title, priority indicator, due date, and tags
 * - Checkbox for marking completion with animation
 * - Selection highlight state for keyboard navigation
 * - Overdue visual indicator (red styling) for incomplete tasks
 * - Proper ARIA attributes for accessibility (role="option", aria-selected)
 * - Memoized for performance in long lists
 *
 * Keyboard Navigation:
 * - TaskItem is presentational; parent list owns focus via roving tabindex
 * - Accepts tabIndex, isSelected, id, and onFocus props from parent
 * - Enter/Space on focused item triggers onClick
 *
 * Event Handling:
 * - Checkbox uses stopPropagation to prevent row onClick from firing
 * - Row click opens task detail; checkbox click toggles completion
 *
 * @example
 * ```tsx
 * <TaskItem
 *   task={task}
 *   isSelected={selectedId === task.id}
 *   tabIndex={selectedId === task.id ? 0 : -1}
 *   id={`task-${task.id}`}
 *   onToggleComplete={handleToggle}
 *   onClick={handleOpenDetail}
 * />
 * ```
 */
export const TaskItem = memo(function TaskItem({
  task,
  isSelected,
  tabIndex,
  id,
  onToggleComplete,
  onClick,
  onFocus,
  className,
  isEntering,
  isExiting,
}: TaskItemProps) {
  const isCompleted = !!task.completedAt;
  // Only show overdue styling for incomplete tasks
  const overdueFlag = !isCompleted && isTaskOverdue(task.dueDate, task.dueTime);

  // Prevent checkbox click from triggering row click
  const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleCheckedChange = useCallback(
    (checked: boolean) => {
      onToggleComplete(task.id, checked);
    },
    [task.id, onToggleComplete]
  );

  const handleRowClick = useCallback(() => {
    onClick?.(task.id);
  }, [task.id, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick?.(task.id);
      }
    },
    [task.id, onClick]
  );

  return (
    <div
      id={id}
      role="option"
      aria-selected={isSelected}
      tabIndex={tabIndex}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      data-selected={isSelected || undefined}
      data-overdue={overdueFlag || undefined}
      data-completed={isCompleted || undefined}
      className={cn(
        // Base styles
        'flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer',
        'transition-colors duration-150',
        // Focus ring
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        // Hover state
        'hover:bg-surface-secondary',
        // Selection highlight
        isSelected && 'bg-surface-secondary ring-1 ring-accent/20',
        // Overdue styling - red left border and subtle background
        overdueFlag && 'bg-red-50 dark:bg-red-900/10 border-l-2 border-l-red-500',
        // Animation states
        isEntering && 'animate-task-enter',
        isExiting && 'animate-task-exit',
        className
      )}
    >
      {/* Checkbox wrapper with click isolation */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Keyboard events are handled by the Checkbox component. The div only prevents click event propagation to the parent row. */}
      <div onClick={handleCheckboxClick} className="shrink-0">
        <Checkbox
          checked={isCompleted}
          onChange={(e) => handleCheckedChange(e.target.checked)}
          aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'complete'}`}
          size="sm"
        />
      </div>

      {/* Priority indicator */}
      <TaskPriority priority={task.priority} className="shrink-0" />

      {/* Task title */}
      <span
        className={cn('flex-1 truncate text-sm', isCompleted && 'line-through text-content-muted')}
        title={task.title}
      >
        {task.title}
      </span>

      {/* Tags */}
      <TaskTags tags={task.tags} maxVisible={2} className="shrink-0 hidden sm:flex" />

      {/* Due date */}
      <TaskDueDate
        dueDate={task.dueDate}
        dueTime={task.dueTime}
        isOverdue={overdueFlag}
        className="shrink-0"
      />
    </div>
  );
});

TaskItem.displayName = 'TaskItem';
