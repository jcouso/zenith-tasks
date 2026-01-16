// src/components/views/SomedayView.tsx
import { useCallback } from 'react';
import { useSomedayTasks, useSomedayCount } from '@/hooks/useViewTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskList } from '@/components/task/TaskList';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import type { Task } from '@/types';

export interface SomedayViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * SomedayView displays tasks with status 'someday'.
 *
 * The Someday view is for tasks that don't have immediate urgency
 * but should be revisited later. It's a holding area for ideas
 * and tasks without specific deadlines.
 *
 * Features:
 * - Displays tasks filtered by status 'someday'
 * - Sorted by manual order field
 * - Shows empty state when no someday tasks exist
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 */
export function SomedayView({
  className,
  'data-testid': testId = 'someday-view',
}: SomedayViewProps) {
  const tasks = useSomedayTasks();
  const count = useSomedayCount();
  const viewMeta = VIEW_META.someday;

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
        <p className="text-sm text-content-secondary mt-1">Ideas and tasks to revisit later</p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <TaskList
          tasks={tasks}
          selectedTaskId={selectedTaskId}
          onTaskSelect={handleTaskSelect}
          onTaskClick={handleTaskClick}
          onTaskComplete={handleTaskComplete}
          emptyStateVariant="someday"
          aria-label="Someday tasks"
          data-testid={`${testId}-list`}
        />
      </main>
    </div>
  );
}

SomedayView.displayName = 'SomedayView';

export default SomedayView;
