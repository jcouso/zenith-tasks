// src/hooks/useViewTasks.ts
import { useMemo } from 'react';
import { useTaskStore } from '@/stores/taskStore';
import { selectInboxTasks, selectAllTasks, selectViewCounts } from '@/stores/selectors';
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
