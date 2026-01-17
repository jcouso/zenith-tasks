// src/components/views/UpcomingView.tsx
import { useCallback, useState, useMemo } from 'react';
import { useUpcomingTasks } from '@/hooks/useUpcomingTasks';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskGroup } from '@/components/task/TaskGroup';
import { EmptyState } from '@/components/ui';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import { DEFAULT_UPCOMING_DAYS } from '@/lib/utils/dates';

export interface UpcomingViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * UpcomingView displays tasks for the next 7 days, grouped by date.
 *
 * This view shows:
 * - Tasks with due dates from today through 6 days from now
 * - Tasks grouped by local calendar day
 * - Empty day placeholders for days without tasks
 *
 * Features:
 * - Automatically refreshes at midnight to keep the 7-day window current
 * - Date headers with "Today", "Tomorrow", or day name format
 * - Tasks sorted by priority (P1 first) then by due time
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 * - Excludes done and archived tasks
 */
export function UpcomingView({
  className,
  'data-testid': testId = 'upcoming-view',
}: UpcomingViewProps) {
  const { groups, totalCount, isLoading } = useUpcomingTasks();
  const viewMeta = VIEW_META.upcoming;

  // State for collapsed groups (controlled mode)
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<string[]>([]);

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // Task actions
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);

  // Handle group collapse toggle
  const handleToggleCollapse = useCallback((groupId: string) => {
    setCollapsedGroupIds((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    );
  }, []);

  // Handle task selection (from TaskGroup)
  const handleSelectTask = useCallback(
    (taskId: string) => {
      setSelectedTaskId(taskId);
    },
    [setSelectedTaskId]
  );

  // Handle task click to open detail panel
  const handleTaskClick = useCallback(
    (taskId: string) => {
      openDetailPanel(taskId);
    },
    [openDetailPanel]
  );

  // Handle task completion toggle
  const handleToggleComplete = useCallback(
    (taskId: string, completed: boolean) => {
      if (completed) {
        void completeTask(taskId);
      } else {
        void uncompleteTask(taskId);
      }
    },
    [completeTask, uncompleteTask]
  );

  // Check if all days are empty
  const allDaysEmpty = useMemo(() => groups.every((g) => g.isEmpty), [groups]);

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
        <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-content-primary">{viewMeta.label}</h1>
          </div>
          <p className="text-sm text-content-secondary mt-1">Loading...</p>
        </header>
        <main className="flex-1 min-h-0 overflow-hidden" />
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-content-primary">{viewMeta.label}</h1>
          {totalCount > 0 && (
            <span
              className="px-2 py-0.5 text-sm bg-gray-100 dark:bg-gray-800 text-content-secondary rounded-full"
              aria-label={`${String(totalCount)} task${totalCount !== 1 ? 's' : ''}`}
            >
              {totalCount}
            </span>
          )}
        </div>
        <p className="text-sm text-content-secondary mt-1">
          {totalCount > 0
            ? `${String(totalCount)} task${totalCount !== 1 ? 's' : ''} in the next ${String(DEFAULT_UPCOMING_DAYS)} days`
            : `Tasks scheduled for the next ${String(DEFAULT_UPCOMING_DAYS)} days`}
        </p>
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-y-auto">
        {allDaysEmpty ? (
          <EmptyState
            variant="upcoming"
            aria-label="Upcoming tasks empty state"
            data-testid={`${testId}-empty`}
          />
        ) : (
          <TaskGroup
            groups={groups}
            collapsedGroupIds={collapsedGroupIds}
            onToggleCollapse={handleToggleCollapse}
            selectedTaskId={selectedTaskId}
            onSelectTask={handleSelectTask}
            onToggleComplete={handleToggleComplete}
            onTaskClick={handleTaskClick}
            emptyGroupMessage="No tasks"
            aria-label="Upcoming tasks grouped by date"
            data-testid={`${testId}-groups`}
          />
        )}
      </main>
    </div>
  );
}

UpcomingView.displayName = 'UpcomingView';

export default UpcomingView;
