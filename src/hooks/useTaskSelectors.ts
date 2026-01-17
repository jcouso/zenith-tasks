// src/hooks/useTaskSelectors.ts
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import {
  selectFilteredTasks,
  selectUpcomingTasksGrouped,
  selectTasksGroupedByProject,
  selectTasksGroupedByTag,
  selectViewCounts,
  selectAllTagsFromTasks,
  selectAllProjectsFromTasks,
  selectOverdueTasks,
} from '@/stores/selectors';
import type { Task, ViewState, ViewCounts, DateString } from '@/stores/types';

/**
 * Hook for flat task list views (inbox, today, someday, all, completed).
 * Returns tasks filtered by current view and applied filters.
 * Uses useMemo for performance optimization.
 */
export function useFilteredTaskList(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  const currentView = useViewStore((state) => state.currentView);
  const searchQuery = useViewStore((state) => state.searchQuery);
  const selectedTags = useViewStore(useShallow((state) => state.selectedTags));
  const selectedProject = useViewStore((state) => state.selectedProject);
  const dateRange = useViewStore(useShallow((state) => state.dateRange));

  const viewState = useMemo(
    (): ViewState => ({
      currentView,
      searchQuery,
      selectedTags,
      selectedProject,
      dateRange,
      projectsViewFilter: { type: 'all' },
      tagsViewFilter: { type: 'all' },
    }),
    [currentView, searchQuery, selectedTags, selectedProject, dateRange]
  );

  return useMemo(() => selectFilteredTasks(tasks, viewState), [tasks, viewState]);
}

/**
 * Hook for upcoming view (grouped by date).
 * Returns tasks grouped by their due date as DateString keys.
 */
export function useUpcomingTasks(): Record<DateString, Task[]> {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const dateRange = useViewStore(useShallow((state) => state.dateRange));

  return useMemo(() => selectUpcomingTasksGrouped(tasks, dateRange), [tasks, dateRange]);
}

/**
 * Hook for project-grouped view.
 * Returns tasks grouped by project name.
 * Tasks without a project are grouped under '(No Project)'.
 */
export function useTasksByProject(): Record<string, Task[]> {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectTasksGroupedByProject(tasks), [tasks]);
}

/**
 * Hook for tag-grouped view.
 * Returns tasks grouped by tag.
 * A task with multiple tags appears in each tag's group.
 * Tasks without tags are grouped under '(No Tags)'.
 */
export function useTasksByTag(): Record<string, Task[]> {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectTasksGroupedByTag(tasks), [tasks]);
}

/**
 * Hook for sidebar view counts.
 * Returns count of tasks for each view type.
 */
export function useViewCounts(): ViewCounts {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectViewCounts(tasks), [tasks]);
}

/**
 * Hook for single task by ID.
 * Returns the task or undefined if not found.
 * Directly subscribes to the specific task for optimal re-renders.
 */
export function useTask(id: string): Task | undefined {
  return useTaskStore((state) => state.tasks[id]);
}

/**
 * Hook for all available tags (for filter dropdowns).
 * Returns sorted unique tags from all non-archived tasks.
 */
export function useAllTags(): string[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectAllTagsFromTasks(tasks), [tasks]);
}

/**
 * Hook for all available projects (for filter dropdowns).
 * Returns sorted unique projects from all non-archived tasks.
 */
export function useAllProjects(): string[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectAllProjectsFromTasks(tasks), [tasks]);
}

/**
 * Hook for overdue tasks (for notifications/badges).
 * Returns tasks sorted by due date (oldest first).
 */
export function useOverdueTasks(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  return useMemo(() => selectOverdueTasks(tasks), [tasks]);
}

/**
 * Hook for current view state.
 * Returns the complete view state for components that need all filters.
 */
export function useViewState(): ViewState {
  const currentView = useViewStore((state) => state.currentView);
  const searchQuery = useViewStore((state) => state.searchQuery);
  const selectedTags = useViewStore(useShallow((state) => state.selectedTags));
  const selectedProject = useViewStore((state) => state.selectedProject);
  const dateRange = useViewStore(useShallow((state) => state.dateRange));

  return useMemo(
    (): ViewState => ({
      currentView,
      searchQuery,
      selectedTags,
      selectedProject,
      dateRange,
      projectsViewFilter: { type: 'all' },
      tagsViewFilter: { type: 'all' },
    }),
    [currentView, searchQuery, selectedTags, selectedProject, dateRange]
  );
}
