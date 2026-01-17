// src/hooks/useViewTasks.ts
import { useMemo } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import {
  selectInboxTasks,
  selectAllTasks,
  selectTodayTasks,
  selectSomedayTasks,
  selectCompletedTasks,
  selectViewCounts,
  isOverdue,
} from '@/stores/selectors';
import type { Task, ViewCounts } from '@/stores/types';

/**
 * Hook for inbox view tasks.
 * Returns tasks with status 'inbox' sorted by order.
 *
 * Uses memoization to prevent unnecessary re-renders when
 * the filtered task list hasn't changed.
 */
export function useInboxTasks(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => selectInboxTasks(tasks), [tasks]);
}

/**
 * Hook for all tasks view.
 * Returns all tasks except archived, sorted by order.
 *
 * Uses memoization to prevent unnecessary re-renders when
 * the filtered task list hasn't changed.
 */
export function useAllTasks(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => selectAllTasks(tasks), [tasks]);
}

/**
 * Hook for inbox task count.
 * More efficient than calling useInboxTasks().length when only count is needed.
 */
export function useInboxCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const counts = useMemo(() => selectViewCounts(tasks), [tasks]);

  return counts.inbox;
}

/**
 * Hook for all tasks count.
 * More efficient than calling useAllTasks().length when only count is needed.
 */
export function useAllTasksCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const counts = useMemo(() => selectViewCounts(tasks), [tasks]);

  return counts.all;
}

/**
 * Generic hook for view counts.
 * Returns all view counts for use in components like sidebar.
 */
export function useViewTaskCounts(): ViewCounts {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => selectViewCounts(tasks), [tasks]);
}

/**
 * Enriched task item for Today view with overdue metadata.
 * Provides additional info for visual indicators.
 */
export interface TodayTaskItem {
  /** The task object */
  task: Task;
  /** Whether the task is overdue */
  isOverdue: boolean;
}

/**
 * Hook for today view tasks.
 * Returns tasks that are due today, have status 'today', or are overdue.
 * Each task includes an isOverdue flag for visual indicators.
 *
 * Uses memoization to prevent unnecessary re-renders when
 * the filtered task list hasn't changed.
 */
export function useTodayTasks(): TodayTaskItem[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => {
    const now = new Date();
    const todayTasks = selectTodayTasks(tasks, now);

    return todayTasks.map((task) => ({
      task,
      isOverdue: isOverdue(task, now),
    }));
  }, [tasks]);
}

/**
 * Hook for today task count.
 * More efficient than calling useTodayTasks().length when only count is needed.
 */
export function useTodayCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const counts = useMemo(() => selectViewCounts(tasks), [tasks]);

  return counts.today;
}

/**
 * Hook for someday view tasks.
 * Returns tasks with status 'someday' sorted by order.
 *
 * Uses memoization to prevent unnecessary re-renders when
 * the filtered task list hasn't changed.
 */
export function useSomedayTasks(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => selectSomedayTasks(tasks), [tasks]);
}

/**
 * Hook for someday task count.
 * More efficient than calling useSomedayTasks().length when only count is needed.
 */
export function useSomedayCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const counts = useMemo(() => selectViewCounts(tasks), [tasks]);

  return counts.someday;
}

/**
 * Hook for completed view tasks.
 * Returns tasks with status 'done' completed within the last 30 days,
 * sorted by completedAt descending (most recent first).
 *
 * Uses memoization to prevent unnecessary re-renders when
 * the filtered task list hasn't changed.
 */
export function useCompletedTasks(): Task[] {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);

  return useMemo(() => {
    const now = new Date();
    return selectCompletedTasks(tasks, now);
  }, [tasks]);
}

/**
 * Hook for completed task count.
 * More efficient than calling useCompletedTasks().length when only count is needed.
 */
export function useCompletedCount(): number {
  const tasksRecord = useTaskStore((state) => state.tasks);
  const tasks = useMemo(() => Object.values(tasksRecord), [tasksRecord]);
  const counts = useMemo(() => selectViewCounts(tasks), [tasks]);

  return counts.completed;
}
