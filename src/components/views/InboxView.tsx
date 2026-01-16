// src/components/views/InboxView.tsx
import { useCallback } from 'react';
import { useInboxTasks, useInboxCount } from '@/hooks/useViewTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskList } from '@/components/task/TaskList';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';

export interface InboxViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * InboxView displays tasks with status 'inbox'.
 *
 * The inbox is the default landing place for tasks that haven't been
 * organized into other views. Users can process inbox tasks by
 * moving them to Today, Upcoming, Someday, or completing them.
 *
 * Features:
 * - Displays tasks filtered by status 'inbox'
 * - Sorted by manual order field
 * - Shows empty state when inbox is empty
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 */
export function InboxView({ className, 'data-testid': testId = 'inbox-view' }: InboxViewProps) {
  const tasks = useInboxTasks();
  const count = useInboxCount();
  const viewMeta = VIEW_META.inbox;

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
        <p className="text-sm text-content-secondary mt-1">Tasks to process and organize</p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <TaskList
          tasks={tasks}
          selectedTaskId={selectedTaskId}
          onTaskSelect={handleTaskSelect}
          onTaskClick={handleTaskClick}
          onTaskComplete={handleTaskComplete}
          emptyStateVariant="inbox"
          aria-label="Inbox tasks"
          data-testid={`${testId}-list`}
        />
      </main>
    </div>
  );
}

InboxView.displayName = 'InboxView';

export default InboxView;
