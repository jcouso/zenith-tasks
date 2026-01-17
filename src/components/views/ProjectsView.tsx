// src/components/views/ProjectsView.tsx
import { useCallback, useState, useMemo, useId } from 'react';
import { ChevronRight, X, Filter } from 'lucide-react';
import { useProjectsTasks } from '@/hooks/useProjectsTasks';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskItem } from '@/components/task/TaskItem';
import { EmptyState, Icon, Button } from '@/components/ui';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import { UNASSIGNED_PROJECT_KEY } from '@/utils/projectUtils';

export interface ProjectsViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * ProjectsView displays tasks grouped by project.
 *
 * This view shows:
 * - All non-archived tasks grouped by their project field
 * - "No Project" section for tasks without a project assignment
 * - Collapsible project sections with task count badges
 * - Filter capability to show only one project at a time
 *
 * Features:
 * - Groups sorted alphabetically with "No Project" last
 * - Tasks within each group sorted by order field
 * - Separate toggle (expand/collapse) and filter (click project name) buttons
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 * - Project filtering with clear filter button
 * - Groups are collapsed by default
 */
export function ProjectsView({
  className,
  'data-testid': testId = 'projects-view',
}: ProjectsViewProps) {
  const { filteredGroups, allGroups, totalCount, isLoading, filter } = useProjectsTasks();
  const viewMeta = VIEW_META.projects;
  const baseId = useId();

  // State for collapsed groups - keyed by projectKey for persistence across filtering
  // Start with all groups collapsed by default
  const [expandedMap, setExpandedMap] = useState<Map<string, boolean>>(() => new Map());

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // View store actions for filtering
  const setProjectsViewFilter = useViewStore((state) => state.setProjectsViewFilter);
  const clearProjectsViewFilter = useViewStore((state) => state.clearProjectsViewFilter);

  // Task actions
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);

  // Handle group expand/collapse toggle
  const handleToggleExpand = useCallback((projectKey: string) => {
    setExpandedMap((prev) => {
      const next = new Map(prev);
      const current = prev.get(projectKey) ?? false;
      next.set(projectKey, !current);
      return next;
    });
  }, []);

  // Check if a group is expanded
  const isExpanded = useCallback(
    (projectKey: string) => expandedMap.get(projectKey) ?? false,
    [expandedMap]
  );

  // Handle task click to open detail panel
  const handleTaskClick = useCallback(
    (taskId: string) => {
      setSelectedTaskId(taskId);
      openDetailPanel(taskId);
    },
    [setSelectedTaskId, openDetailPanel]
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

  // Handle filter to specific project
  const handleFilterToProject = useCallback(
    (projectKey: string) => {
      if (projectKey === UNASSIGNED_PROJECT_KEY) {
        setProjectsViewFilter({ type: 'unassigned' });
      } else {
        setProjectsViewFilter({ type: 'project', key: projectKey });
      }
    },
    [setProjectsViewFilter]
  );

  // Handle clear filter
  const handleClearFilter = useCallback(() => {
    clearProjectsViewFilter();
  }, [clearProjectsViewFilter]);

  // Get filter display text
  const filterDisplayText = useMemo(() => {
    if (filter.type === 'all') return null;
    if (filter.type === 'unassigned') return 'No Project';
    // Find the display label for the filtered project
    const group = allGroups.find((g) => g.projectKey === filter.key);
    return group?.displayLabel ?? filter.key;
  }, [filter, allGroups]);

  // Count of projects (for header display)
  const projectCount = allGroups.length;

  // Check if all groups are empty
  const allGroupsEmpty = filteredGroups.length === 0;

  // NOTE: visibleTaskIds will be needed for keyboard navigation
  // TODO: Integrate with useKeyboardNavigation hook when implementing keyboard navigation
  // For now, the IDs can be derived from filteredGroups and isExpanded when needed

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
            ? `${String(totalCount)} task${totalCount !== 1 ? 's' : ''} across ${String(projectCount)} project${projectCount !== 1 ? 's' : ''}`
            : 'Tasks organized by project'}
        </p>

        {/* Active filter indicator */}
        {filter.type !== 'all' && filterDisplayText && (
          <div className="flex items-center gap-2 mt-2" data-testid={`${testId}-filter-indicator`}>
            <span className="text-sm text-content-secondary flex items-center gap-1">
              <Icon icon={Filter} size="sm" className="text-content-muted" />
              Filtered to:
            </span>
            <span className="px-2 py-0.5 text-sm bg-accent/10 text-accent rounded-md font-medium">
              {filterDisplayText}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilter}
              aria-label="Clear filter"
              data-testid={`${testId}-clear-filter`}
            >
              <Icon icon={X} size="sm" />
              Clear
            </Button>
          </div>
        )}
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-y-auto">
        {allGroupsEmpty ? (
          <EmptyState
            variant="projects"
            aria-label="Projects view empty state"
            data-testid={`${testId}-empty`}
          />
        ) : (
          <div
            role="region"
            aria-label="Project groups"
            className="divide-y divide-border"
            data-testid={`${testId}-groups`}
          >
            {filteredGroups.map((group) => {
              const groupExpanded = isExpanded(group.projectKey);
              const isUnassigned = group.projectKey === UNASSIGNED_PROJECT_KEY;
              const contentId = `${baseId}-content-${group.projectKey}`;

              return (
                <div key={group.projectKey} data-testid={`${testId}-project-${group.projectKey}`}>
                  {/* Project Header with Toggle and Filter */}
                  <div
                    className={cn(
                      'sticky top-0 z-10 bg-surface dark:bg-surface-elevated',
                      isUnassigned && 'opacity-80'
                    )}
                  >
                    <div className="flex items-center gap-1 px-3 py-2">
                      {/* Toggle Button (Expand/Collapse) */}
                      <button
                        type="button"
                        onClick={() => handleToggleExpand(group.projectKey)}
                        aria-expanded={groupExpanded}
                        aria-controls={contentId}
                        data-testid={`${testId}-toggle-${group.projectKey}`}
                        className={cn(
                          'flex items-center justify-center w-8 h-8 rounded',
                          'hover:bg-surface-secondary dark:hover:bg-surface-secondary',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
                        )}
                        aria-label={
                          groupExpanded
                            ? `Collapse ${group.displayLabel}`
                            : `Expand ${group.displayLabel}`
                        }
                      >
                        <Icon
                          icon={ChevronRight}
                          size="sm"
                          className={cn(
                            'text-content-muted transition-transform duration-150',
                            'motion-reduce:transition-none',
                            groupExpanded && 'rotate-90'
                          )}
                        />
                      </button>

                      {/* Project Name (Click to filter) */}
                      <button
                        type="button"
                        onClick={() => handleFilterToProject(group.projectKey)}
                        data-testid={`${testId}-filter-${group.projectKey}`}
                        className={cn(
                          'flex-1 flex items-center gap-2 text-left py-1 px-2 rounded',
                          'text-sm font-semibold text-content dark:text-content',
                          'hover:bg-surface-secondary dark:hover:bg-surface-secondary',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
                        )}
                        aria-label={`Filter to ${group.displayLabel}`}
                      >
                        <span className="truncate">{group.displayLabel}</span>
                        {/* Task Count Badge */}
                        <span
                          className="text-xs text-content-muted tabular-nums bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded-full"
                          data-testid={`${testId}-count-${group.projectKey}`}
                        >
                          {group.totalCount}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Task List (Collapsible) */}
                  {groupExpanded && (
                    <div id={contentId} data-testid={`${testId}-tasks-${group.projectKey}`}>
                      {group.tasks.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-content-muted">
                          No tasks in this project
                        </div>
                      ) : (
                        <div role="list" className="divide-y divide-border">
                          {group.tasks.map((task) => (
                            <div key={task.id} role="listitem">
                              <TaskItem
                                task={task}
                                isSelected={selectedTaskId === task.id}
                                tabIndex={selectedTaskId === task.id ? 0 : -1}
                                id={`${baseId}-task-${task.id}`}
                                onToggleComplete={handleToggleComplete}
                                onClick={handleTaskClick}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

ProjectsView.displayName = 'ProjectsView';

export default ProjectsView;
