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
import type { Task, ViewType, ViewState, DateString, DateRange } from './types';

/**
 * Parse a date string to a Date object.
 * Uses parseISO from date-fns which correctly handles ISO date strings (YYYY-MM-DD)
 * and interprets them as local timezone dates, not UTC.
 */
function parseDateString(dateStr: string): Date {
  return parseISO(dateStr);
}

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
 */
export function matchesSearch(task: Task, query: string): boolean {
  if (!query.trim()) return true;

  const lowerQuery = query.toLowerCase();

  // Check title
  if (task.title.toLowerCase().includes(lowerQuery)) {
    return true;
  }

  // Check description
  if (task.description && task.description.toLowerCase().includes(lowerQuery)) {
    return true;
  }

  // Check notes
  if (task.notes.some((note) => note.content.toLowerCase().includes(lowerQuery))) {
    return true;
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
      const dateA = new Date(a.dueDate!).getTime();
      const dateB = new Date(b.dueDate!).getTime();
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
      const dateA = new Date(a.completedAt!).getTime();
      const dateB = new Date(b.completedAt!).getTime();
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
    const dateKey = toDateString(parseDateString(task.dueDate!));
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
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
    if (!grouped[projectKey]) {
      grouped[projectKey] = [];
    }
    grouped[projectKey].push(task);
  }

  // Sort tasks within each group by order
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => a.order - b.order);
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
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(task);
    } else {
      // Task appears in each of its tag groups
      for (const tag of task.tags) {
        if (!grouped[tag]) {
          grouped[tag] = [];
        }
        grouped[tag].push(task);
      }
    }
  }

  // Sort tasks within each group by order
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => a.order - b.order);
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
