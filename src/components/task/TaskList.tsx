// src/components/task/TaskList.tsx
import { useCallback, useRef, useEffect } from 'react';
import { cn } from '@/lib/cn';
import { TaskItem } from './TaskItem';
import { EmptyState, type EmptyStateVariant } from '@/components/ui';
import { useTaskListKeyboard } from '@/hooks/useTaskListKeyboard';
import type { Task } from '@/types';

export interface TaskListProps {
  /** Array of tasks to display */
  tasks: Task[];
  /** Currently selected task ID (controlled) */
  selectedTaskId: string | null;
  /** Callback when selection changes */
  onTaskSelect: (taskId: string | null) => void;
  /** Callback when a task row is clicked (e.g., to open detail panel) */
  onTaskClick?: (task: Task) => void;
  /** Callback when a task's completion status is toggled */
  onTaskComplete?: (taskId: string, completed: boolean) => void;
  /** Empty state variant to display when tasks array is empty */
  emptyStateVariant?: EmptyStateVariant;
  /** Callback for empty state action button */
  onEmptyAction?: () => void;
  /** Label for empty state action button */
  emptyActionLabel?: string;
  /** Whether keyboard navigation is enabled (default: true) */
  keyboardNavEnabled?: boolean;
  /** Additional CSS classes for the container */
  className?: string;
  /** Accessible label for the list */
  'aria-label'?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * TaskList displays a list of tasks with keyboard navigation and selection support.
 *
 * This is a **presentational component** - it receives all state and callbacks as props.
 * Use TaskListContainer for a connected version that manages selection and fetches tasks.
 *
 * Features:
 * - Renders TaskItem for each task with selection state
 * - Keyboard navigation (j/k, arrow keys) when focused
 * - Empty state with configurable variant and action
 * - ARIA listbox pattern for accessibility
 * - Roving tabindex for proper focus management
 *
 * @example
 * ```tsx
 * <TaskList
 *   tasks={tasks}
 *   selectedTaskId={selectedId}
 *   onTaskSelect={setSelectedId}
 *   onTaskClick={handleOpenDetail}
 *   onTaskComplete={handleToggleComplete}
 *   emptyStateVariant="inbox"
 * />
 * ```
 */
export function TaskList({
  tasks,
  selectedTaskId,
  onTaskSelect,
  onTaskClick,
  onTaskComplete,
  emptyStateVariant = 'tasks',
  onEmptyAction,
  emptyActionLabel,
  keyboardNavEnabled = true,
  className,
  'aria-label': ariaLabel = 'Task list',
  'data-testid': testId = 'task-list',
}: TaskListProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation hook
  const { handleKeyDown } = useTaskListKeyboard({
    tasks,
    selectedTaskId,
    onTaskSelect,
    enabled: keyboardNavEnabled,
  });

  // Scroll selected item into view when selection changes
  useEffect(() => {
    if (!selectedTaskId || !listRef.current) return;

    // Use the id attribute we set on TaskItem
    const selectedElement = listRef.current.querySelector(`#task-${CSS.escape(selectedTaskId)}`);
    if (selectedElement && typeof selectedElement.scrollIntoView === 'function') {
      selectedElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedTaskId]);

  // Handlers for TaskItem callbacks
  const handleItemClick = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) {
        onTaskSelect(taskId);
        onTaskClick?.(task);
      }
    },
    [tasks, onTaskSelect, onTaskClick]
  );

  const handleItemFocus = useCallback(
    (taskId: string) => {
      // Update selection when item receives focus (roving tabindex pattern)
      onTaskSelect(taskId);
    },
    [onTaskSelect]
  );

  const handleToggleComplete = useCallback(
    (taskId: string, completed: boolean) => {
      onTaskComplete?.(taskId, completed);
    },
    [onTaskComplete]
  );

  // Empty state
  if (tasks.length === 0) {
    const emptyStateAction = onEmptyAction
      ? {
          label: emptyActionLabel ?? 'Add Task',
          onClick: onEmptyAction,
        }
      : undefined;

    return (
      <EmptyState
        variant={emptyStateVariant}
        {...(emptyStateAction && { action: emptyStateAction })}
        data-testid={`${testId}-empty`}
      />
    );
  }

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={ariaLabel}
      aria-activedescendant={selectedTaskId ? `task-${selectedTaskId}` : undefined}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={cn('focus-visible:outline-none', className)}
      data-testid={testId}
    >
      {tasks.map((task) => {
        const isSelected = task.id === selectedTaskId;
        return (
          <TaskItem
            key={task.id}
            task={task}
            isSelected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            id={`task-${task.id}`}
            onToggleComplete={handleToggleComplete}
            onClick={handleItemClick}
            onFocus={() => handleItemFocus(task.id)}
          />
        );
      })}
    </div>
  );
}

TaskList.displayName = 'TaskList';
