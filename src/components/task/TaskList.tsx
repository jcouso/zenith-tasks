// src/components/task/TaskList.tsx
import { useCallback, useRef } from 'react';
import { cn } from '@/lib/cn';
import { EmptyState, type EmptyStateVariant } from '@/components/ui';
import { VirtualTaskList, type VirtualTaskListHandle } from './VirtualTaskList';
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
 * TaskList displays a virtualized list of tasks with keyboard navigation and selection support.
 *
 * This is a **presentational component** - it receives all state and callbacks as props.
 * Use TaskListContainer for a connected version that manages selection and fetches tasks.
 *
 * Features:
 * - Virtualized rendering for smooth 60fps scrolling with 1000+ items
 * - Keyboard navigation (j/k, arrow keys) when focused
 * - Automatic scroll-to-selection when selectedTaskId changes
 * - Empty state with configurable variant and action
 * - ARIA listbox pattern for accessibility
 *
 * **Important**: The parent container must have a defined height for virtualization to work.
 * The component uses `h-full` to fill its container.
 *
 * @example
 * ```tsx
 * // Parent container must have a defined height
 * <div className="h-96">
 *   <TaskList
 *     tasks={tasks}
 *     selectedTaskId={selectedId}
 *     onTaskSelect={setSelectedId}
 *     onTaskClick={handleOpenDetail}
 *     onTaskComplete={handleToggleComplete}
 *     emptyStateVariant="inbox"
 *   />
 * </div>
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
  const virtualListRef = useRef<VirtualTaskListHandle>(null);

  // Keyboard navigation hook
  // VirtualTaskList handles scroll-to-selection automatically when selectedTaskId changes
  const { handleKeyDown } = useTaskListKeyboard({
    tasks,
    selectedTaskId,
    onTaskSelect,
    enabled: keyboardNavEnabled,
  });

  // Adapter: VirtualTaskList.onTaskSelect(task) -> TaskList.onTaskSelect(taskId) + onTaskClick(task)
  const handleVirtualTaskSelect = useCallback(
    (task: Task) => {
      onTaskSelect(task.id);
      onTaskClick?.(task);
    },
    [onTaskSelect, onTaskClick]
  );

  // Adapter: VirtualTaskList.onTaskToggle -> TaskList.onTaskComplete
  const handleVirtualTaskToggle = useCallback(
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
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Keyboard events handled by child listbox
    <div onKeyDown={handleKeyDown} className={cn('h-full min-h-0', className)} data-testid={testId}>
      <VirtualTaskList
        ref={virtualListRef}
        tasks={tasks}
        selectedTaskId={selectedTaskId}
        onTaskSelect={handleVirtualTaskSelect}
        onTaskToggle={handleVirtualTaskToggle}
        aria-label={ariaLabel}
        data-testid={`${testId}-virtual`}
      />
    </div>
  );
}

TaskList.displayName = 'TaskList';
