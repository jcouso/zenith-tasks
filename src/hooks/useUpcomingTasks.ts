// src/hooks/useUpcomingTasks.ts
import { useMemo } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import { useMidnightTick } from './useMidnightTick';
import {
  getNext7DateKeys,
  formatUpcomingDateLabel,
  parseLocalDateKey,
  formatISODate,
  startOfDay,
  addDays,
  parseISODate,
  isTaskEligibleForActiveViews,
  parseTimeToMinutes,
} from '@/lib/utils/dates';
import type { Task, TaskPriority } from '@/types';
import type { TaskGroupData } from '@/components/task/TaskGroup';

/**
 * Extended TaskGroupData with additional metadata for the upcoming view.
 */
export interface UpcomingDateGroup extends TaskGroupData {
  /** Date key in YYYY-MM-DD format */
  dateKey: string;
  /** Whether this day has no tasks */
  isEmpty: boolean;
}

/**
 * Priority ordering map for sorting (P1 first, P4 last).
 */
const PRIORITY_ORDER: Record<TaskPriority, number> = {
  p1: 1,
  p2: 2,
  p3: 3,
  p4: 4,
};

/**
 * Parses a task's dueDate safely, handling null/undefined/invalid values.
 * Returns the Date at local midnight or null if invalid.
 */
function parseDueDate(dueDate: string | null | undefined): Date | null {
  if (!dueDate) return null;
  return parseISODate(dueDate);
}

/**
 * Hook for upcoming view tasks.
 * Returns tasks grouped by date for the next 7 days.
 *
 * Features:
 * - Automatically recalculates at midnight (via useMidnightTick)
 * - Groups tasks by local calendar day
 * - Returns all 7 days including empty ones
 * - Sorts by priority (P1 first), then by dueTime
 * - Excludes done and archived tasks
 *
 * @returns Object containing groups, total count, and loading state
 *
 * @example
 * ```typescript
 * function UpcomingView() {
 *   const { groups, totalCount, isLoading } = useUpcomingTasks();
 *
 *   return (
 *     <div>
 *       <header>Upcoming ({totalCount} tasks)</header>
 *       {groups.map(group => (
 *         <TaskGroup key={group.dateKey} {...group} />
 *       ))}
 *     </div>
 *   );
 * }
 * ```
 */
export function useUpcomingTasks(): {
  groups: UpcomingDateGroup[];
  totalCount: number;
  isLoading: boolean;
} {
  // Get current date key - updates at midnight
  const todayKey = useMidnightTick();

  // Subscribe to all tasks
  const tasksRecord = useTaskStore((state) => state.tasks);
  const isLoading = useTaskStore((state) => state.isLoading);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  const groups = useMemo(() => {
    // Get the 7-day window date keys
    const todayDate = parseLocalDateKey(todayKey);
    if (!todayDate) {
      // Fallback if todayKey is somehow invalid
      return [];
    }

    const dateKeys = getNext7DateKeys(todayDate);

    // Calculate the end boundary (exclusive): startOfDay(today + 7)
    const endDateKey = formatISODate(addDays(startOfDay(todayDate), 7));

    // Filter tasks that are:
    // 1. Not archived or done
    // 2. Have a valid dueDate
    // 3. DueDate is within the 7-day window (todayKey <= dueDate < endDateKey)
    const eligibleTasks = tasks.filter((task) => {
      if (!isTaskEligibleForActiveViews(task.status)) return false;

      const parsed = parseDueDate(task.dueDate);
      if (!parsed) return false;

      const taskDateKey = formatISODate(startOfDay(parsed));

      // Start-inclusive, end-exclusive: [todayKey, endDateKey)
      return taskDateKey >= todayKey && taskDateKey < endDateKey;
    });

    // Group tasks by their local calendar day
    const grouped = new Map<string, Task[]>();
    dateKeys.forEach((key) => grouped.set(key, []));

    eligibleTasks.forEach((task) => {
      const parsed = parseDueDate(task.dueDate);
      if (!parsed) return;

      const key = formatISODate(startOfDay(parsed));
      const group = grouped.get(key);
      if (group) {
        group.push(task);
      }
    });

    // Sort tasks within each group:
    // 1. By priority (P1 first, P4 last)
    // 2. By dueTime (earlier times first, tasks without time last)
    grouped.forEach((groupTasks) => {
      groupTasks.sort((a, b) => {
        // Primary sort: priority
        const priorityDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (priorityDiff !== 0) return priorityDiff;

        // Secondary sort: dueTime
        const aTime = parseTimeToMinutes(a.dueTime);
        const bTime = parseTimeToMinutes(b.dueTime);

        // Tasks with time come before tasks without
        if (aTime !== null && bTime === null) return -1;
        if (aTime === null && bTime !== null) return 1;
        if (aTime !== null && bTime !== null) return aTime - bTime;

        // Tertiary sort: order (for stable sort)
        return a.order - b.order;
      });
    });

    // Build the result array with all 7 days
    return dateKeys.map(
      (dateKey): UpcomingDateGroup => ({
        id: dateKey,
        dateKey,
        label: formatUpcomingDateLabel(dateKey, todayDate),
        tasks: grouped.get(dateKey) ?? [],
        isEmpty: (grouped.get(dateKey) ?? []).length === 0,
      })
    );
  }, [tasks, todayKey]);

  const totalCount = useMemo(() => groups.reduce((sum, g) => sum + g.tasks.length, 0), [groups]);

  return { groups, totalCount, isLoading };
}

/**
 * Hook for upcoming task count only.
 * More efficient than useUpcomingTasks when only the count is needed.
 */
export function useUpcomingCount(): number {
  const { totalCount } = useUpcomingTasks();
  return totalCount;
}
