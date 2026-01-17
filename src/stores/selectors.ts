// src/stores/selectors.ts
import {
  startOfDay,
  endOfDay,
  addDays,
  subDays,
  format,
  isSameDay,
  isBefore,
  isAfter,
  parseISO,
} from 'date-fns';
import type {
  Task,
  ViewType,
  ViewState,
  DateString,
  DateRange,
  ViewCounts,
  ProjectsViewFilter,
} from './types';
import {
  normalizeProjectKey,
  getProjectDisplayLabel,
  compareProjectKeys,
  UNASSIGNED_PROJECT_KEY,
} from '@/utils/projectUtils';

/**
 * Parse a date string to a Date object.
 * Uses parseISO from date-fns which correctly handles ISO date strings (YYYY-MM-DD)
 * and interprets them as local timezone dates, not UTC.
 */
function parseDateString(dateStr: string): Date {
  return parseISO(dateStr);
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Maximum content length to search in descriptions and notes.
 * Limits search scope to prevent UI jank on large datasets.
 */
export const MAX_SEARCH_CONTENT_LENGTH = 500;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Converts a Date to a DateString (YYYY-MM-DD format).
 * Used as keys in grouped selectors for consistency.
 */
export function toDateString(date: Date): DateString {
  return format(date, 'yyyy-MM-dd') as DateString;
}

/**
 * Case-insensitive search matching in task title, description, and notes.
 * Returns true if query matches any of these fields.
 * Description and note content are truncated to MAX_SEARCH_CONTENT_LENGTH for performance.
 */
export function matchesSearch(task: Task, query: string): boolean {
  if (!query.trim()) return true;

  const lowerQuery = query.toLowerCase();

  // Check title (always search full title)
  if (task.title.toLowerCase().includes(lowerQuery)) {
    return true;
  }

  // Check description (truncated for performance)
  if (task.description) {
    const truncatedDesc = task.description.slice(0, MAX_SEARCH_CONTENT_LENGTH);
    if (truncatedDesc.toLowerCase().includes(lowerQuery)) {
      return true;
    }
  }

  // Check notes (truncated for performance)
  for (const note of task.notes) {
    const truncatedContent = note.content.slice(0, MAX_SEARCH_CONTENT_LENGTH);
    if (truncatedContent.toLowerCase().includes(lowerQuery)) {
      return true;
    }
  }

  return false;
}

/**
 * Check if task has ALL specified tags (AND logic).
 * Returns true if tags array is empty (no filter applied).
 */
export function matchesTags(task: Task, tags: string[]): boolean {
  if (tags.length === 0) return true;
  return tags.every((tag) => task.tags.includes(tag));
}

/**
 * Check if task matches the project filter.
 * Returns true if filter is null (no filter applied).
 */
export function matchesProject(task: Task, project: string | null): boolean {
  if (project === null) return true;
  return task.project === project;
}

/**
 * Check if task is overdue.
 * A task is overdue if:
 * - It has a due date in the past (before start of today)
 * - Status is NOT 'done' AND NOT 'archived'
 *
 * @param task - The task to check
 * @param now - Optional reference date (defaults to new Date())
 */
export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (!task.dueDate) return false;
  if (task.status === 'done' || task.status === 'archived') return false;

  const dueDate = parseDateString(task.dueDate);
  const todayStart = startOfDay(now);

  return isBefore(dueDate, todayStart);
}

/**
 * Check if task is due today.
 *
 * @param task - The task to check
 * @param now - Optional reference date (defaults to new Date())
 */
export function isDueToday(task: Task, now: Date = new Date()): boolean {
  if (!task.dueDate) return false;

  const dueDate = parseDateString(task.dueDate);
  return isSameDay(dueDate, now);
}

/**
 * Check if task is due within a date range (exclusive of start for upcoming).
 * Start is exclusive, end is inclusive.
 *
 * @param task - The task to check
 * @param start - Start date (exclusive)
 * @param end - End date (inclusive)
 */
export function isDueInRange(task: Task, start: Date, end: Date): boolean {
  if (!task.dueDate) return false;

  const dueDate = parseDateString(task.dueDate);
  const startDay = startOfDay(start);
  const endDay = endOfDay(end);

  return isAfter(dueDate, startDay) && !isAfter(dueDate, endDay);
}

// ============================================================================
// View-Specific Selectors
// ============================================================================

/**
 * Select tasks in inbox (status === 'inbox').
 */
export function selectInboxTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status === 'inbox').sort((a, b) => a.order - b.order);
}

/**
 * Select tasks for "Today" view.
 * Includes:
 * - Tasks with status 'today'
 * - Tasks due today
 * - Overdue tasks (not done/archived)
 *
 * Uses Set to ensure no duplicates (task might match multiple criteria).
 *
 * @param tasks - All tasks
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectTodayTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const resultSet = new Set<Task>();

  for (const task of tasks) {
    // Status is 'today'
    if (task.status === 'today') {
      resultSet.add(task);
      continue;
    }

    // Due today (any status except archived)
    if (task.status !== 'archived' && isDueToday(task, now)) {
      resultSet.add(task);
      continue;
    }

    // Overdue (handles done/archived check internally)
    if (isOverdue(task, now)) {
      resultSet.add(task);
    }
  }

  return Array.from(resultSet).sort((a, b) => a.order - b.order);
}

/**
 * Select tasks for "Upcoming" view.
 * Returns tasks with due dates in the specified range (default: next 7 days).
 * Excludes today (use selectTodayTasks for today).
 * Excludes archived tasks.
 *
 * @param tasks - All tasks
 * @param dateRange - Optional custom date range (defaults to tomorrow to 7 days from now)
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectUpcomingTasks(
  tasks: Task[],
  dateRange?: DateRange | null,
  now: Date = new Date()
): Task[] {
  const start = dateRange?.start ?? now;
  const end = dateRange?.end ?? addDays(now, 7);

  return tasks
    .filter((task) => {
      if (task.status === 'archived') return false;
      return isDueInRange(task, start, end);
    })
    .sort((a, b) => {
      // Sort by due date first, then by order
      // At this point we know dueDate exists due to isDueInRange filter
      const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
      const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
      if (dateA !== dateB) return dateA - dateB;
      return a.order - b.order;
    });
}

/**
 * Select tasks with status 'someday'.
 */
export function selectSomedayTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status === 'someday').sort((a, b) => a.order - b.order);
}

/**
 * Select completed tasks (status 'done') from the last 30 days.
 * Uses completedAt field for the 30-day filter.
 *
 * @param tasks - All tasks
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectCompletedTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const thirtyDaysAgo = subDays(now, 30);

  return tasks
    .filter((task) => {
      if (task.status !== 'done') return false;
      if (!task.completedAt) return false;

      const completedAt = new Date(task.completedAt);
      return !isBefore(completedAt, startOfDay(thirtyDaysAgo));
    })
    .sort((a, b) => {
      // Sort by completedAt descending (most recent first)
      // At this point we know completedAt exists due to filter above
      const dateA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const dateB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return dateB - dateA;
    });
}

/**
 * Select all tasks except archived.
 */
export function selectAllTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status !== 'archived').sort((a, b) => a.order - b.order);
}

/**
 * Select tasks by a specific project.
 * Does not filter by status (use with grouped selectors).
 */
export function selectTasksByProject(tasks: Task[], project: string | null): Task[] {
  return tasks
    .filter((task) => task.status !== 'archived' && task.project === project)
    .sort((a, b) => a.order - b.order);
}

/**
 * Select tasks that have ALL specified tags (AND logic).
 * Does not filter by status (use with grouped selectors).
 */
export function selectTasksByTags(tasks: Task[], tags: string[]): Task[] {
  if (tags.length === 0) {
    return tasks.filter((task) => task.status !== 'archived').sort((a, b) => a.order - b.order);
  }

  return tasks
    .filter((task) => task.status !== 'archived' && matchesTags(task, tags))
    .sort((a, b) => a.order - b.order);
}

// ============================================================================
// Grouped Selectors
// ============================================================================

/**
 * Select upcoming tasks grouped by date.
 * Keys are DateString (YYYY-MM-DD format).
 *
 * @param tasks - All tasks
 * @param dateRange - Optional custom date range
 * @param now - Optional reference date
 */
export function selectUpcomingTasksGrouped(
  tasks: Task[],
  dateRange?: DateRange | null,
  now: Date = new Date()
): Record<DateString, Task[]> {
  const upcomingTasks = selectUpcomingTasks(tasks, dateRange, now);
  const grouped: Record<DateString, Task[]> = {};

  for (const task of upcomingTasks) {
    // We know dueDate exists because selectUpcomingTasks filters for it
    if (!task.dueDate) continue;
    const dateKey = toDateString(parseDateString(task.dueDate));
    grouped[dateKey] ??= [];
    grouped[dateKey].push(task);
  }

  return grouped;
}

/**
 * Select tasks grouped by project.
 * Uses '(No Project)' key for tasks without a project.
 * Excludes archived tasks.
 */
export function selectTasksGroupedByProject(tasks: Task[]): Record<string, Task[]> {
  const grouped: Record<string, Task[]> = {};

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    const projectKey = task.project ?? '(No Project)';
    grouped[projectKey] ??= [];
    grouped[projectKey].push(task);
  }

  // Sort tasks within each group by order
  for (const key of Object.keys(grouped)) {
    const group = grouped[key];
    if (group) {
      group.sort((a, b) => a.order - b.order);
    }
  }

  return grouped;
}

/**
 * Select tasks grouped by tag.
 * A task appears in each tag group it belongs to.
 * Excludes archived tasks.
 */
export function selectTasksGroupedByTag(tasks: Task[]): Record<string, Task[]> {
  const grouped: Record<string, Task[]> = {};

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    if (task.tags.length === 0) {
      // Tasks without tags go to '(No Tags)' group
      const key = '(No Tags)';
      grouped[key] ??= [];
      grouped[key].push(task);
    } else {
      // Task appears in each of its tag groups
      for (const tag of task.tags) {
        grouped[tag] ??= [];
        grouped[tag].push(task);
      }
    }
  }

  // Sort tasks within each group by order
  for (const key of Object.keys(grouped)) {
    const group = grouped[key];
    if (group) {
      group.sort((a, b) => a.order - b.order);
    }
  }

  return grouped;
}

/**
 * Get all unique tags from tasks (for filter dropdowns).
 * Excludes archived tasks.
 */
export function selectAllTagsFromTasks(tasks: Task[]): string[] {
  const tagsSet = new Set<string>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;
    for (const tag of task.tags) {
      tagsSet.add(tag);
    }
  }

  return Array.from(tagsSet).sort();
}

/**
 * Get all unique projects from tasks (for filter dropdowns).
 * Excludes archived tasks and null projects.
 */
export function selectAllProjectsFromTasks(tasks: Task[]): string[] {
  const projectsSet = new Set<string>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;
    if (task.project) {
      projectsSet.add(task.project);
    }
  }

  return Array.from(projectsSet).sort();
}

// ============================================================================
// Project Group Selectors (for Projects View)
// ============================================================================

/**
 * Represents a project group with normalized key, display label, tasks, and count.
 */
export interface ProjectGroup {
  /** Normalized project key (lowercase, trimmed, or UNASSIGNED_PROJECT_KEY) */
  projectKey: string;
  /** Display label for the group header */
  displayLabel: string;
  /** Tasks in this group, sorted by order */
  tasks: Task[];
  /** Total count of tasks in the group */
  totalCount: number;
}

/**
 * Select tasks grouped by project using normalized keys.
 * Returns an array of ProjectGroup objects sorted alphabetically with unassigned last.
 * Excludes archived tasks.
 *
 * Key design decisions:
 * - Uses normalizeProjectKey for consistent grouping (handles null, empty, whitespace)
 * - Uses UNASSIGNED_PROJECT_KEY sentinel to prevent collision with real "No Project" names
 * - Preserves original display label (with proper casing)
 * - Sorts groups alphabetically with unassigned last
 * - Sorts tasks within each group by order field
 *
 * @param tasks - All tasks
 * @returns Array of ProjectGroup objects
 */
export function selectProjectGroups(tasks: Task[]): ProjectGroup[] {
  // Map from normalized key to { displayLabel, tasks }
  const groupMap = new Map<string, { displayLabel: string; tasks: Task[] }>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    const key = normalizeProjectKey(task.project);
    const display = getProjectDisplayLabel(task.project);

    const existingGroup = groupMap.get(key);
    if (existingGroup) {
      existingGroup.tasks.push(task);
    } else {
      groupMap.set(key, { displayLabel: display, tasks: [task] });
    }
  }

  // Build ProjectGroup array
  const groups: ProjectGroup[] = [];
  for (const [projectKey, data] of groupMap) {
    // Sort tasks within each group by order field
    data.tasks.sort((a, b) => a.order - b.order);

    groups.push({
      projectKey,
      displayLabel: data.displayLabel,
      tasks: data.tasks,
      totalCount: data.tasks.length,
    });
  }

  // Sort groups alphabetically with unassigned last
  groups.sort((a, b) => compareProjectKeys(a.projectKey, b.projectKey));

  return groups;
}

/**
 * Filter project groups based on the ProjectsViewFilter.
 *
 * @param groups - Array of ProjectGroup objects
 * @param filter - The current filter state
 * @returns Filtered array of ProjectGroup objects
 */
export function selectFilteredProjectGroups(
  groups: ProjectGroup[],
  filter: ProjectsViewFilter
): ProjectGroup[] {
  if (filter.type === 'all') {
    return groups;
  }

  if (filter.type === 'unassigned') {
    return groups.filter((g) => g.projectKey === UNASSIGNED_PROJECT_KEY);
  }

  // filter.type === 'project'
  return groups.filter((g) => g.projectKey === filter.key);
}

// ============================================================================
// Tag Group Selectors (for Tags View)
// ============================================================================

import {
  extractAllTags,
  groupTasksByTag,
  filterTasksByTagsIntersection,
  countUntaggedTasks,
  NO_TAGS_KEY,
  type TagInfo,
  type TagGroup,
} from '@/utils/tagUtils';
import type { TagsViewFilter } from './types';

// Re-export types for convenience
export { NO_TAGS_KEY };
export type { TagInfo, TagGroup };

/**
 * Represents a tag group with full task objects (for rendering).
 * Similar to ProjectGroup but for tags.
 */
export interface TagGroupWithTasks {
  /** Normalized tag key (lowercase, trimmed, or NO_TAGS_KEY) */
  tagKey: string;
  /** Display label for the group header */
  displayLabel: string;
  /** Tasks in this group, sorted by order */
  tasks: Task[];
  /** Total count of tasks in the group */
  totalCount: number;
}

/**
 * Select all unique tags from tasks with counts.
 * Returns TagInfo objects sorted alphabetically by canonical form.
 * Excludes archived tasks.
 *
 * @param tasks - All tasks
 * @returns Array of TagInfo objects with canonical key, display label, and count
 */
export function selectAllTags(tasks: Task[]): TagInfo[] {
  return extractAllTags(tasks);
}

/**
 * Select tasks grouped by tag using canonical keys.
 * Returns an array of TagGroupWithTasks objects sorted alphabetically with "No Tags" last.
 * Excludes archived tasks.
 *
 * Key design decisions:
 * - Uses canonical tag keys (lowercase, trimmed) for consistent grouping
 * - Uses NO_TAGS_KEY sentinel for tasks without tags
 * - Preserves original display label (with proper casing from first occurrence)
 * - A task appears in each of its tag groups
 * - Sorts groups alphabetically with "No Tags" last
 * - Sorts tasks within each group by order field
 *
 * @param tasks - All tasks
 * @returns Array of TagGroupWithTasks objects
 */
export function selectTagGroups(tasks: Task[]): TagGroupWithTasks[] {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const groups = groupTasksByTag(tasks);

  return groups.map((group) => ({
    tagKey: group.canonical,
    displayLabel: group.display,
    tasks: group.taskIds
      .map((id) => taskMap.get(id))
      .filter((t): t is Task => t !== undefined)
      .sort((a, b) => a.order - b.order),
    totalCount: group.taskIds.length,
  }));
}

/**
 * Filter tag groups based on the TagsViewFilter.
 *
 * @param groups - Array of TagGroupWithTasks objects
 * @param filter - The current filter state
 * @param tasks - All tasks (needed for 'selected' filter to compute intersection)
 * @returns Filtered/transformed array based on filter type
 */
export function selectFilteredTagGroups(
  groups: TagGroupWithTasks[],
  filter: TagsViewFilter,
  tasks: Task[]
): TagGroupWithTasks[] {
  if (filter.type === 'all') {
    return groups;
  }

  if (filter.type === 'untagged') {
    return groups.filter((g) => g.tagKey === NO_TAGS_KEY);
  }

  if (filter.type === 'tag') {
    return groups.filter((g) => g.tagKey === filter.key);
  }

  // filter.type === 'selected' - intersection filter
  // Return a single synthetic group containing tasks that match ALL selected tags
  const filteredTasks = filterTasksByTagsIntersection(tasks, filter.tags);

  if (filteredTasks.length === 0) {
    return [];
  }

  // Create synthetic group for filtered results
  const displayLabel =
    filter.tags.length === 1
      ? (filter.tags[0] ?? 'Selected')
      : `${String(filter.tags.length)} tags selected`;

  return [
    {
      tagKey: '__FILTERED__',
      displayLabel,
      tasks: filteredTasks,
      totalCount: filteredTasks.length,
    },
  ];
}

/**
 * Get count of untagged tasks.
 * Excludes archived tasks.
 *
 * @param tasks - All tasks
 * @returns Number of tasks without tags
 */
export function selectUntaggedCount(tasks: Task[]): number {
  return countUntaggedTasks(tasks);
}

// ============================================================================
// View Selector Configuration
// ============================================================================

type ViewSelectorFn = (task: Task, now: Date, viewState: ViewState) => boolean;

/**
 * View selector configuration mapping ViewType to filter functions.
 * Each function returns true if the task should be included in that view.
 */
const viewSelectors: Record<ViewType, ViewSelectorFn> = {
  inbox: (task) => task.status === 'inbox',

  today: (task, now) => {
    // Status 'today' OR due today OR overdue (not done/archived)
    return task.status === 'today' || isDueToday(task, now) || isOverdue(task, now);
  },

  upcoming: (task, now, viewState) => {
    if (task.status === 'archived') return false;
    const start = viewState.dateRange?.start ?? now;
    const end = viewState.dateRange?.end ?? addDays(now, 7);
    return isDueInRange(task, start, end);
  },

  someday: (task) => task.status === 'someday',

  completed: (task, now) => {
    if (task.status !== 'done' || !task.completedAt) return false;
    const thirtyDaysAgo = subDays(now, 30);
    const completedAt = new Date(task.completedAt);
    return !isBefore(completedAt, startOfDay(thirtyDaysAgo));
  },

  all: (task) => task.status !== 'archived',

  projects: (task) => task.status !== 'archived',

  tags: (task) => task.status !== 'archived',

  // Search view - filtering is handled by the search store
  search: (task) => task.status !== 'archived',
};

// ============================================================================
// Composite Selector
// ============================================================================

/**
 * Select filtered tasks based on current view state.
 * Combines view filtering with search, tag, and project filters.
 * Single-pass filtering for performance.
 *
 * @param tasks - All tasks (as array)
 * @param viewState - Current view state from viewStore
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectFilteredTasks(
  tasks: Task[],
  viewState: ViewState,
  now: Date = new Date()
): Task[] {
  const viewSelector = viewSelectors[viewState.currentView];

  // Handle today view specially to ensure no duplicates
  if (viewState.currentView === 'today') {
    const resultSet = new Set<Task>();

    for (const task of tasks) {
      // Apply view filter
      if (!viewSelector(task, now, viewState)) continue;

      // Apply additional filters
      if (viewState.searchQuery && !matchesSearch(task, viewState.searchQuery)) continue;
      if (viewState.selectedTags.length && !matchesTags(task, viewState.selectedTags)) continue;
      if (viewState.selectedProject && !matchesProject(task, viewState.selectedProject)) continue;

      resultSet.add(task);
    }

    return Array.from(resultSet).sort((a, b) => a.order - b.order);
  }

  // Standard single-pass filtering for other views
  return tasks
    .filter((task) => {
      // Apply view filter
      if (!viewSelector(task, now, viewState)) return false;

      // Apply search filter
      if (viewState.searchQuery && !matchesSearch(task, viewState.searchQuery)) return false;

      // Apply tag filter (AND logic)
      if (viewState.selectedTags.length && !matchesTags(task, viewState.selectedTags)) return false;

      // Apply project filter
      if (viewState.selectedProject && !matchesProject(task, viewState.selectedProject))
        return false;

      return true;
    })
    .sort((a, b) => {
      // For completed view, sort by completedAt descending
      if (viewState.currentView === 'completed' && a.completedAt && b.completedAt) {
        const dateA = new Date(a.completedAt).getTime();
        const dateB = new Date(b.completedAt).getTime();
        return dateB - dateA;
      }

      // For upcoming view, sort by due date then order
      if (viewState.currentView === 'upcoming' && a.dueDate && b.dueDate) {
        const dateA = new Date(a.dueDate).getTime();
        const dateB = new Date(b.dueDate).getTime();
        if (dateA !== dateB) return dateA - dateB;
      }

      // Default: sort by order
      return a.order - b.order;
    });
}

// ============================================================================
// Individual Task Selectors
// ============================================================================

/**
 * Select a single task by ID (for detail panel).
 * Returns undefined if task not found.
 *
 * @param tasks - Tasks record map (id -> Task)
 * @param id - Task ID to find
 */
export function selectTaskById(tasks: Record<string, Task>, id: string): Task | undefined {
  return tasks[id];
}

/**
 * Select all overdue tasks (for notifications/badges).
 * Sorted by due date ascending (oldest overdue first).
 *
 * @param tasks - All tasks array
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectOverdueTasks(tasks: Task[], now: Date = new Date()): Task[] {
  return tasks
    .filter((task) => isOverdue(task, now))
    .sort((a, b) => {
      // We know dueDate exists because isOverdue returns false for tasks without dueDate
      const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
      const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
      return dateA - dateB; // Oldest overdue first
    });
}

// ============================================================================
// View Counts Selector
// ============================================================================

/**
 * Calculate task counts for each view (for sidebar badges).
 * Single-pass through tasks for efficiency.
 *
 * @param tasks - All tasks array
 * @param now - Optional reference date (defaults to new Date())
 */
export function selectViewCounts(tasks: Task[], now: Date = new Date()): ViewCounts {
  const counts: ViewCounts = {
    inbox: 0,
    today: 0,
    upcoming: 0,
    someday: 0,
    projects: 0,
    tags: 0,
    all: 0,
    completed: 0,
    search: 0, // Search count is handled by the search store
  };

  const thirtyDaysAgo = subDays(now, 30);
  const sevenDaysFromNow = addDays(now, 7);

  // Single pass through tasks
  for (const task of tasks) {
    if (task.status === 'archived') continue;

    // All non-archived tasks
    counts.all++;

    // Inbox count
    if (task.status === 'inbox') counts.inbox++;

    // Someday count
    if (task.status === 'someday') counts.someday++;

    // Today count: status 'today', due today, or overdue
    if (task.status === 'today' || isDueToday(task, now) || isOverdue(task, now)) {
      counts.today++;
    }

    // Completed count: done in last 30 days
    if (task.status === 'done' && task.completedAt) {
      const completedAt = new Date(task.completedAt);
      if (!isBefore(completedAt, startOfDay(thirtyDaysAgo))) {
        counts.completed++;
      }
    }

    // Upcoming count: due in next 7 days (excluding today)
    if (task.dueDate && isDueInRange(task, now, sevenDaysFromNow)) {
      counts.upcoming++;
    }
  }

  // Projects and tags show all non-archived tasks
  counts.projects = counts.all;
  counts.tags = counts.all;

  return counts;
}

// ============================================================================
// Memoization Utilities
// ============================================================================

/**
 * Simple memoization helper with reference equality check.
 * Caches the last result and returns it if all arguments are reference-equal.
 *
 * Note: This is a simple single-entry cache. For more complex scenarios,
 * consider using libraries like reselect or proxy-memoize.
 *
 * @param selector - The selector function to memoize
 */
export function createMemoizedSelector<Args extends unknown[], R>(
  selector: (...args: Args) => R
): (...args: Args) => R {
  let lastArgs: Args | null = null;
  let lastResult: R;

  return (...args: Args): R => {
    // Check if all arguments are reference-equal to last call
    const cachedArgs = lastArgs;
    if (
      cachedArgs &&
      args.length === cachedArgs.length &&
      args.every((arg, i) => arg === cachedArgs[i])
    ) {
      return lastResult;
    }

    // Compute new result
    lastArgs = args;
    lastResult = selector(...args);
    return lastResult;
  };
}

// Export memoized versions of frequently-used selectors
export const memoizedSelectViewCounts = createMemoizedSelector(selectViewCounts);
export const memoizedSelectFilteredTasks = createMemoizedSelector(selectFilteredTasks);

// ============================================================================
// Tag Statistics Selector (for Tag Management)
// ============================================================================

/**
 * Tag statistics with name, count, and affected task IDs.
 * Used for tag management features (rename, delete).
 */
export interface TagStats {
  /** Canonical tag name (lowercase) */
  canonical: string;
  /** Display name (preserves original case from first occurrence) */
  name: string;
  /** Number of tasks with this tag */
  count: number;
  /** IDs of tasks that have this tag */
  taskIds: string[];
}

/**
 * Select tag statistics from tasks.
 * Returns an array of TagStats objects sorted alphabetically by name.
 * Excludes archived tasks.
 *
 * Used by tag management features (rename, delete) to show affected task counts.
 *
 * @param tasks - All tasks
 * @returns Array of TagStats objects
 */
export function selectTagStats(tasks: Task[]): TagStats[] {
  const statsMap = new Map<string, { name: string; count: number; taskIds: string[] }>();

  for (const task of tasks) {
    if (task.status === 'archived') continue;

    for (const tag of task.tags) {
      const canonical = tag.toLowerCase().trim();
      const existing = statsMap.get(canonical);
      if (existing) {
        existing.count++;
        existing.taskIds.push(task.id);
      } else {
        statsMap.set(canonical, { name: tag.trim(), count: 1, taskIds: [task.id] });
      }
    }
  }

  return Array.from(statsMap.entries())
    .map(([canonical, data]) => ({
      canonical,
      name: data.name,
      count: data.count,
      taskIds: data.taskIds,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Memoized version for performance
export const memoizedSelectTagStats = createMemoizedSelector(selectTagStats);
