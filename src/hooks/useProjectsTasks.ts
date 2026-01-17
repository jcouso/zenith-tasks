// src/hooks/useProjectsTasks.ts
import { useMemo } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import {
  selectProjectGroups,
  selectFilteredProjectGroups,
  type ProjectGroup,
} from '@/stores/selectors';
import type { ProjectsViewFilter } from '@/stores/types';

/**
 * Return type for the useProjectsTasks hook.
 */
export interface UseProjectsTasksResult {
  /** All project groups (before filtering) */
  allGroups: ProjectGroup[];
  /** Filtered project groups (based on current filter) */
  filteredGroups: ProjectGroup[];
  /** Total count of tasks across all filtered groups */
  totalCount: number;
  /** Total count of project groups (including "No Project") */
  projectCount: number;
  /** Whether the store is still loading */
  isLoading: boolean;
  /** Current filter state */
  filter: ProjectsViewFilter;
}

/**
 * Hook for Projects View tasks.
 *
 * Returns tasks grouped by project with filtering support.
 * Groups are sorted alphabetically with "No Project" last.
 * Tasks within each group are sorted by order.
 *
 * Features:
 * - Memoized grouping to prevent unnecessary re-renders
 * - Filter support (all, specific project, unassigned)
 * - Excludes archived tasks
 *
 * @returns Object containing groups, counts, and filter state
 *
 * @example
 * ```tsx
 * function ProjectsView() {
 *   const { filteredGroups, totalCount, filter } = useProjectsTasks();
 *
 *   return (
 *     <div>
 *       <header>Projects ({totalCount} tasks)</header>
 *       {filteredGroups.map(group => (
 *         <ProjectGroup key={group.projectKey} {...group} />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useProjectsTasks(): UseProjectsTasksResult {
  // Subscribe to task store
  const tasksRecord = useTaskStore((state) => state.tasks);
  const isLoading = useTaskStore((state) => state.isLoading);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  // Subscribe to filter state
  const filter = useViewStore((state) => state.projectsViewFilter);

  // Compute all groups (memoized)
  const allGroups = useMemo(() => selectProjectGroups(tasks), [tasks]);

  // Apply filter (memoized)
  const filteredGroups = useMemo(
    () => selectFilteredProjectGroups(allGroups, filter),
    [allGroups, filter]
  );

  // Compute total count across filtered groups
  const totalCount = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.totalCount, 0),
    [filteredGroups]
  );

  // Count of project groups (not including "No Project" in name, but count all groups)
  const projectCount = allGroups.length;

  return {
    allGroups,
    filteredGroups,
    totalCount,
    projectCount,
    isLoading,
    filter,
  };
}

/**
 * Hook for project count only.
 * More efficient than useProjectsTasks when only count is needed.
 *
 * @returns Number of unique project groups (including "No Project")
 */
export function useProjectsCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const groups = useMemo(() => selectProjectGroups(tasks), [tasks]);

  return groups.length;
}

/**
 * Hook for total task count across all projects.
 *
 * @returns Total number of non-archived tasks
 */
export function useProjectsTotalTaskCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const groups = useMemo(() => selectProjectGroups(tasks), [tasks]);

  return useMemo(() => groups.reduce((sum, g) => sum + g.totalCount, 0), [groups]);
}
