// src/components/views/TodayView.tsx
import { useCallback, useMemo } from 'react';
import { useTodayTasks, useTodayCount } from '@/hooks/useViewTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskList } from '@/components/task/TaskList';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import type { Task } from '@/types';

export interface TodayViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * TodayView displays tasks for the current day.
 *
 * The Today view aggregates:
 * - Tasks with status 'today'
 * - Tasks due today
 * - Overdue tasks (not done/archived)
 *
 * Features:
 * - Displays tasks filtered for today view
 * - Overdue tasks are visually highlighted with red styling
 * - Sorted by order field
 * - Shows empty state when no tasks for today
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 */
export function TodayView({ className, 'data-testid': testId = 'today-view' }: TodayViewProps) {
  const todayTaskItems = useTodayTasks();
  const count = useTodayCount();
  const viewMeta = VIEW_META.today;

  // Extract tasks array for TaskList
  const tasks = useMemo(() => todayTaskItems.map((item) => item.task), [todayTaskItems]);

  // Create a Set of overdue task IDs for quick lookup
  const overdueTaskIds = useMemo(
    () => new Set(todayTaskItems.filter((item) => item.isOverdue).map((item) => item.task.id)),
    [todayTaskItems]
  );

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
    (task: Task) => {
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

  // Count overdue tasks for display
  const overdueCount = overdueTaskIds.size;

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
          {overdueCount > 0 && (
            <span
              className="px-2 py-0.5 text-sm bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-full"
              aria-label={`${String(overdueCount)} overdue`}
              data-testid={`${testId}-overdue-badge`}
            >
              {overdueCount} overdue
            </span>
          )}
        </div>
        <p className="text-sm text-content-secondary mt-1">
          {overdueCount > 0
            ? `Tasks due today plus ${String(overdueCount)} overdue`
            : 'Focus on what needs to be done today'}
        </p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <TaskList
          tasks={tasks}
          selectedTaskId={selectedTaskId}
          onTaskSelect={handleTaskSelect}
          onTaskClick={handleTaskClick}
          onTaskComplete={handleTaskComplete}
          emptyStateVariant="today"
          aria-label="Today's tasks"
          data-testid={`${testId}-list`}
        />
      </main>
    </div>
  );
}

TodayView.displayName = 'TodayView';

export default TodayView;
