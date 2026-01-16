// src/components/views/AllTasksView.tsx
import { useCallback } from 'react';
import { useAllTasks, useAllTasksCount } from '@/hooks/useViewTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskList } from '@/components/task/TaskList';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';

export interface AllTasksViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * AllTasksView displays all tasks except archived.
 *
 * This view provides a comprehensive list of all active tasks across
 * all statuses (inbox, today, upcoming, someday, done). Only archived
 * tasks are excluded from this view.
 *
 * Features:
 * - Displays all non-archived tasks
 * - Sorted by manual order field
 * - Shows empty state when no tasks exist
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 */
export function AllTasksView({
  className,
  'data-testid': testId = 'all-tasks-view',
}: AllTasksViewProps) {
  const tasks = useAllTasks();
  const count = useAllTasksCount();
  const viewMeta = VIEW_META.all;

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // Task actions
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);

  // Handle task selection change
  const handleTaskSelect = useCallback(
    (taskId: string | null) => {
      setSelectedTaskId(taskId);
    },
    [setSelectedTaskId]
  );

  // Handle task click to open detail panel
  const handleTaskClick = useCallback(
    (task: { id: string }) => {
      openDetailPanel(task.id);
    },
    [openDetailPanel]
  );

  // Handle task completion toggle
  const handleTaskComplete = useCallback(
    (taskId: string, completed: boolean) => {
      if (completed) {
        void completeTask(taskId);
      } else {
        void uncompleteTask(taskId);
      }
    },
    [completeTask, uncompleteTask]
  );

  return (
    <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-content-primary">{viewMeta.label}</h1>
          {count > 0 && (
            <span
              className="px-2 py-0.5 text-sm bg-gray-100 dark:bg-gray-800 text-content-secondary rounded-full"
              aria-label={`${String(count)} tasks`}
            >
              {count}
            </span>
          )}
        </div>
        <p className="text-sm text-content-secondary mt-1">Everything except archived</p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <TaskList
          tasks={tasks}
          selectedTaskId={selectedTaskId}
          onTaskSelect={handleTaskSelect}
          onTaskClick={handleTaskClick}
          onTaskComplete={handleTaskComplete}
          emptyStateVariant="all"
          aria-label="All tasks"
          data-testid={`${testId}-list`}
        />
      </main>
    </div>
  );
}

AllTasksView.displayName = 'AllTasksView';

export default AllTasksView;
