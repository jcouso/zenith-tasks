// src/components/views/CompletedView.tsx
import { useCallback, useEffect, useReducer } from 'react';
import { useCompletedTasks, useCompletedCount } from '@/hooks/useViewTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskList } from '@/components/task/TaskList';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import { COMPLETED_LOOKBACK_DAYS } from '@/lib/utils/dates';
import type { Task } from '@/types';

export interface CompletedViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * CompletedView displays completed tasks from the last 30 days.
 *
 * This view shows:
 * - Tasks with status 'done'
 * - Completed within the last COMPLETED_LOOKBACK_DAYS (30) days
 * - Sorted by completedAt descending (most recent first)
 *
 * Features:
 * - Refreshes cutoff date on visibility change (handles midnight crossing)
 * - Empty state when no completed tasks
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 *
 * Note: Tasks in this view display with strikethrough styling since they are completed.
 * The completedAt timestamp can be viewed in the task detail panel.
 */
export function CompletedView({
  className,
  'data-testid': testId = 'completed-view',
}: CompletedViewProps) {
  // Force re-render when tab becomes visible (handles midnight crossing)
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        forceUpdate();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Reactive subscription - updates when tasks change
  const completedTasks = useCompletedTasks();
  const count = useCompletedCount();
  const viewMeta = VIEW_META.completed;

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // Task actions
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
    (task: Task) => {
      openDetailPanel(task.id);
    },
    [openDetailPanel]
  );

  // Handle task completion toggle (in completed view, toggle means uncomplete)
  const handleTaskComplete = useCallback(
    (taskId: string, completed: boolean) => {
      if (!completed) {
        void uncompleteTask(taskId);
      }
      // If completed is true, task is already done - no-op
    },
    [uncompleteTask]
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
              aria-label={`${String(count)} task${count !== 1 ? 's' : ''}`}
            >
              {count}
            </span>
          )}
        </div>
        <p className="text-sm text-content-secondary mt-1">
          {count > 0
            ? `${String(count)} task${count !== 1 ? 's' : ''} completed in the last ${String(COMPLETED_LOOKBACK_DAYS)} days`
            : `Tasks completed in the last ${String(COMPLETED_LOOKBACK_DAYS)} days`}
        </p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <TaskList
          tasks={completedTasks}
          selectedTaskId={selectedTaskId}
          onTaskSelect={handleTaskSelect}
          onTaskClick={handleTaskClick}
          onTaskComplete={handleTaskComplete}
          emptyStateVariant="completed"
          aria-label="Completed tasks"
          data-testid={`${testId}-list`}
        />
      </main>
    </div>
  );
}

CompletedView.displayName = 'CompletedView';

export default CompletedView;
