// src/hooks/useTagsTasks.ts
import { useMemo, useCallback } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import {
  selectAllTags,
  selectTagGroups,
  selectFilteredTagGroups,
  selectUntaggedCount,
  type TagInfo,
  type TagGroupWithTasks,
} from '@/stores/selectors';
import type { TagsViewFilter } from '@/stores/types';
import type { Task } from '@/types';
import { filterTasksByTagsIntersection } from '@/utils/tagUtils';

/**
 * Return type for the useTagsTasks hook.
 */
export interface UseTagsTasksResult {
  /** All unique tags with counts (sorted alphabetically) */
  allTags: TagInfo[];
  /** All tag groups (before filtering) */
  allGroups: TagGroupWithTasks[];
  /** Filtered tag groups (based on current filter) */
  filteredGroups: TagGroupWithTasks[];
  /** Total count of tasks across all filtered groups */
  totalCount: number;
  /** Count of unique tags */
  tagCount: number;
  /** Count of tasks without tags */
  untaggedCount: number;
  /** Whether the store is still loading */
  isLoading: boolean;
  /** Current filter state */
  filter: TagsViewFilter;
  /** Selected tags (canonical form) when filter type is 'selected', empty otherwise */
  selectedTags: string[];
  /** Check if a tag is currently selected */
  isTagSelected: (canonicalTag: string) => boolean;
  /** Whether any tags are selected (filtering mode active) */
  isFiltering: boolean;
  /** Tasks filtered by selected tags (for filtered view) */
  filteredTasks: Task[];
}

/**
 * Hook for Tags View tasks.
 *
 * Returns tasks grouped by tag with filtering support.
 * Groups are sorted alphabetically with "No Tags" last.
 * Tasks within each group are sorted by order.
 *
 * Features:
 * - Memoized grouping to prevent unnecessary re-renders
 * - Filter support (all, selected tags, specific tag, untagged)
 * - Multi-tag selection with intersection (AND) logic
 * - Excludes archived tasks
 *
 * @returns Object containing groups, tags, counts, and filter state
 *
 * @example
 * ```tsx
 * function TagsView() {
 *   const { filteredGroups, allTags, isFiltering, selectedTags } = useTagsTasks();
 *
 *   return (
 *     <div>
 *       <TagSelectionBar tags={allTags} selectedTags={selectedTags} />
 *       {isFiltering ? (
 *         <FilteredTaskList />
 *       ) : (
 *         filteredGroups.map(group => (
 *           <TagGroup key={group.tagKey} {...group} />
 *         ))
 *       )}
 *     </div>
 *   );
 * }
 * ```
 */
export function useTagsTasks(): UseTagsTasksResult {
  // Subscribe to task store
  const tasksRecord = useTaskStore((state) => state.tasks);
  const isLoading = useTaskStore((state) => state.isLoading);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  // Subscribe to filter state
  const filter = useViewStore((state) => state.tagsViewFilter);

  // Compute all tags (memoized)
  const allTags = useMemo(() => selectAllTags(tasks), [tasks]);

  // Compute all groups (memoized)
  const allGroups = useMemo(() => selectTagGroups(tasks), [tasks]);

  // Compute untagged count (memoized)
  const untaggedCount = useMemo(() => selectUntaggedCount(tasks), [tasks]);

  // Get selected tags from filter
  const selectedTags = useMemo(() => {
    if (filter.type === 'selected') {
      return [...filter.tags]; // Defensive copy
    }
    return [];
  }, [filter]);

  // Create selectedSet for isTagSelected callback
  const selectedSet = useMemo(() => new Set(selectedTags), [selectedTags]);

  // Check if a tag is selected
  const isTagSelected = useCallback(
    (canonicalTag: string): boolean => selectedSet.has(canonicalTag),
    [selectedSet]
  );

  // Apply filter (memoized)
  const filteredGroups = useMemo(
    () => selectFilteredTagGroups(allGroups, filter, tasks),
    [allGroups, filter, tasks]
  );

  // Compute filtered tasks for 'selected' filter mode
  const filteredTasks = useMemo(() => {
    if (filter.type === 'selected' && filter.tags.length > 0) {
      return filterTasksByTagsIntersection(tasks, filter.tags);
    }
    return [];
  }, [tasks, filter]);

  // Compute total count across filtered groups
  const totalCount = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.totalCount, 0),
    [filteredGroups]
  );

  // Count of unique tags
  const tagCount = allTags.length;

  // Whether filtering mode is active
  const isFiltering = filter.type === 'selected' && selectedTags.length > 0;

  return {
    allTags,
    allGroups,
    filteredGroups,
    totalCount,
    tagCount,
    untaggedCount,
    isLoading,
    filter,
    selectedTags,
    isTagSelected,
    isFiltering,
    filteredTasks,
  };
}

/**
 * Hook for tag count only.
 * More efficient than useTagsTasks when only count is needed.
 *
 * @returns Number of unique tags
 */
export function useTagsCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const allTags = useMemo(() => selectAllTags(tasks), [tasks]);

  return allTags.length;
}

/**
 * Hook for total task count with tags.
 *
 * @returns Total number of non-archived tasks that have at least one tag
 */
export function useTaggedTaskCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(
    () => tasks.filter((task) => task.status !== 'archived' && task.tags.length > 0).length,
    [tasks]
  );
}
