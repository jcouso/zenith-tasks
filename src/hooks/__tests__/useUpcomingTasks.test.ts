// src/hooks/__tests__/useUpcomingTasks.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTaskStore } from '@/stores/taskStore';
import { useUpcomingTasks, useUpcomingCount } from '../useUpcomingTasks';
import type { Task, TaskStatus, TaskPriority } from '@/types';

// Helper to create a test task
function createTestTask(overrides: Partial<Task> = {}): Task {
  const now = new Date().toISOString();
  return {
    id: `task-${Math.random().toString(36).slice(2)}`,
    title: 'Test Task',
    description: null,
    status: 'inbox' as TaskStatus,
    priority: 'p3' as TaskPriority,
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Reset store to initial state
function resetStore() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('useUpcomingTasks', () => {
  beforeEach(() => {
    resetStore();
    // Set a fixed time for consistent test results: Jan 15, 2025, 12:00 PM
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2025, 0, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('7-day window filtering', () => {
    it('filters tasks within 7-day window', () => {
      // Today: Jan 15, 2025
      // Window: Jan 15 - Jan 21 (inclusive)
      const task1 = createTestTask({ id: 'today', dueDate: '2025-01-15', order: 0 }); // Today
      const task2 = createTestTask({ id: 'tomorrow', dueDate: '2025-01-16', order: 1 }); // Tomorrow
      const task3 = createTestTask({ id: 'day3', dueDate: '2025-01-17', order: 2 }); // Day 3
      const task4 = createTestTask({ id: 'day6', dueDate: '2025-01-21', order: 3 }); // Day 6 (last)

      useTaskStore.setState({
        tasks: {
          today: task1,
          tomorrow: task2,
          day3: task3,
          day6: task4,
        },
        taskIds: ['today', 'tomorrow', 'day3', 'day6'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      // All 4 tasks should be included
      expect(result.current.totalCount).toBe(4);
    });

    it('excludes tasks outside 7-day window - before today', () => {
      const pastTask = createTestTask({ id: 'past', dueDate: '2025-01-14', order: 0 }); // Yesterday

      useTaskStore.setState({
        tasks: { past: pastTask },
        taskIds: ['past'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(0);
      expect(result.current.groups.every((g) => g.isEmpty)).toBe(true);
    });

    it('excludes tasks outside 7-day window - after 7 days', () => {
      // Jan 22 is day 7 (outside window since window is [today, today+6])
      const futureTask = createTestTask({ id: 'future', dueDate: '2025-01-22', order: 0 });

      useTaskStore.setState({
        tasks: { future: futureTask },
        taskIds: ['future'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(0);
    });

    it('includes task on day 6 (boundary)', () => {
      // Jan 21 is day 6 - should be included
      const boundaryTask = createTestTask({ id: 'boundary', dueDate: '2025-01-21', order: 0 });

      useTaskStore.setState({
        tasks: { boundary: boundaryTask },
        taskIds: ['boundary'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(1);
      const day6Group = result.current.groups.find((g) => g.dateKey === '2025-01-21');
      expect(day6Group?.tasks).toHaveLength(1);
    });

    it('excludes task on day 7 (boundary)', () => {
      // Jan 22 is day 7 - should NOT be included
      const outsideTask = createTestTask({ id: 'outside', dueDate: '2025-01-22', order: 0 });

      useTaskStore.setState({
        tasks: { outside: outsideTask },
        taskIds: ['outside'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(0);
    });
  });

  describe('task status filtering', () => {
    it('excludes archived tasks', () => {
      const archivedTask = createTestTask({
        id: 'archived',
        status: 'archived',
        dueDate: '2025-01-16',
        order: 0,
      });
      const activeTask = createTestTask({
        id: 'active',
        status: 'inbox',
        dueDate: '2025-01-16',
        order: 1,
      });

      useTaskStore.setState({
        tasks: { archived: archivedTask, active: activeTask },
        taskIds: ['archived', 'active'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(1);
      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      expect(tomorrowGroup?.tasks).toHaveLength(1);
      expect(tomorrowGroup?.tasks[0]?.id).toBe('active');
    });

    it('excludes done tasks', () => {
      const doneTask = createTestTask({
        id: 'done',
        status: 'done',
        dueDate: '2025-01-16',
        completedAt: '2025-01-14T10:00:00Z',
        order: 0,
      });
      const activeTask = createTestTask({
        id: 'active',
        status: 'today',
        dueDate: '2025-01-16',
        order: 1,
      });

      useTaskStore.setState({
        tasks: { done: doneTask, active: activeTask },
        taskIds: ['done', 'active'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(1);
      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      expect(tomorrowGroup?.tasks).toHaveLength(1);
      expect(tomorrowGroup?.tasks[0]?.id).toBe('active');
    });

    it('includes tasks with various active statuses', () => {
      const inboxTask = createTestTask({
        id: 'inbox',
        status: 'inbox',
        dueDate: '2025-01-16',
        order: 0,
      });
      const todayTask = createTestTask({
        id: 'today',
        status: 'today',
        dueDate: '2025-01-16',
        order: 1,
      });
      const upcomingTask = createTestTask({
        id: 'upcoming',
        status: 'upcoming',
        dueDate: '2025-01-16',
        order: 2,
      });
      const somedayTask = createTestTask({
        id: 'someday',
        status: 'someday',
        dueDate: '2025-01-16',
        order: 3,
      });

      useTaskStore.setState({
        tasks: {
          inbox: inboxTask,
          today: todayTask,
          upcoming: upcomingTask,
          someday: somedayTask,
        },
        taskIds: ['inbox', 'today', 'upcoming', 'someday'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.totalCount).toBe(4);
    });
  });

  describe('date grouping', () => {
    it('groups tasks by date correctly', () => {
      const task1 = createTestTask({ id: 'task1', dueDate: '2025-01-15', order: 0 });
      const task2 = createTestTask({ id: 'task2', dueDate: '2025-01-15', order: 1 });
      const task3 = createTestTask({ id: 'task3', dueDate: '2025-01-16', order: 2 });

      useTaskStore.setState({
        tasks: { task1, task2, task3 },
        taskIds: ['task1', 'task2', 'task3'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const todayGroup = result.current.groups.find((g) => g.dateKey === '2025-01-15');
      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');

      expect(todayGroup?.tasks).toHaveLength(2);
      expect(tomorrowGroup?.tasks).toHaveLength(1);
    });

    it('returns all 7 days including empty ones', () => {
      // Only add one task for tomorrow
      const task = createTestTask({ id: 'task', dueDate: '2025-01-16', order: 0 });

      useTaskStore.setState({
        tasks: { task },
        taskIds: ['task'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      // Should have 7 groups
      expect(result.current.groups).toHaveLength(7);

      // Check date keys for all 7 days
      const dateKeys = result.current.groups.map((g) => g.dateKey);
      expect(dateKeys).toEqual([
        '2025-01-15',
        '2025-01-16',
        '2025-01-17',
        '2025-01-18',
        '2025-01-19',
        '2025-01-20',
        '2025-01-21',
      ]);

      // Check that empty days have isEmpty flag
      const todayGroup = result.current.groups.find((g) => g.dateKey === '2025-01-15');
      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');

      expect(todayGroup?.isEmpty).toBe(true);
      expect(tomorrowGroup?.isEmpty).toBe(false);
    });

    it('provides correct labels for date groups', () => {
      const { result } = renderHook(() => useUpcomingTasks());

      // Today's label
      const todayGroup = result.current.groups.find((g) => g.dateKey === '2025-01-15');
      expect(todayGroup?.label).toBe('Today');

      // Tomorrow's label
      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      expect(tomorrowGroup?.label).toBe('Tomorrow');

      // Friday Jan 17
      const fridayGroup = result.current.groups.find((g) => g.dateKey === '2025-01-17');
      expect(fridayGroup?.label).toBe('Friday, Jan 17');
    });
  });

  describe('sorting within groups', () => {
    it('sorts tasks by priority within day - P1 first', () => {
      const p4Task = createTestTask({
        id: 'p4',
        priority: 'p4',
        dueDate: '2025-01-16',
        order: 0,
      });
      const p1Task = createTestTask({
        id: 'p1',
        priority: 'p1',
        dueDate: '2025-01-16',
        order: 1,
      });
      const p2Task = createTestTask({
        id: 'p2',
        priority: 'p2',
        dueDate: '2025-01-16',
        order: 2,
      });
      const p3Task = createTestTask({
        id: 'p3',
        priority: 'p3',
        dueDate: '2025-01-16',
        order: 3,
      });

      useTaskStore.setState({
        tasks: { p4: p4Task, p1: p1Task, p2: p2Task, p3: p3Task },
        taskIds: ['p4', 'p1', 'p2', 'p3'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      const taskIds = tomorrowGroup?.tasks.map((t) => t.id);

      // Should be sorted by priority: P1, P2, P3, P4
      expect(taskIds).toEqual(['p1', 'p2', 'p3', 'p4']);
    });

    it('sorts tasks by due time when priority equals', () => {
      const lateTask = createTestTask({
        id: 'late',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: '15:00',
        order: 0,
      });
      const earlyTask = createTestTask({
        id: 'early',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: '09:00',
        order: 1,
      });
      const midTask = createTestTask({
        id: 'mid',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: '12:00',
        order: 2,
      });

      useTaskStore.setState({
        tasks: { late: lateTask, early: earlyTask, mid: midTask },
        taskIds: ['late', 'early', 'mid'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      const taskIds = tomorrowGroup?.tasks.map((t) => t.id);

      // Should be sorted by time: 09:00, 12:00, 15:00
      expect(taskIds).toEqual(['early', 'mid', 'late']);
    });

    it('handles tasks without due time - sorted after timed tasks', () => {
      const noTimeTask = createTestTask({
        id: 'notime',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: null,
        order: 0,
      });
      const timedTask = createTestTask({
        id: 'timed',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: '14:00',
        order: 1,
      });

      useTaskStore.setState({
        tasks: { notime: noTimeTask, timed: timedTask },
        taskIds: ['notime', 'timed'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      const taskIds = tomorrowGroup?.tasks.map((t) => t.id);

      // Timed task should come before task without time (same priority)
      expect(taskIds).toEqual(['timed', 'notime']);
    });

    it('sorts by priority first, then time, then order', () => {
      const p2NoTime = createTestTask({
        id: 'p2-notime',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: null,
        order: 0,
      });
      const p1Late = createTestTask({
        id: 'p1-late',
        priority: 'p1',
        dueDate: '2025-01-16',
        dueTime: '15:00',
        order: 1,
      });
      const p1Early = createTestTask({
        id: 'p1-early',
        priority: 'p1',
        dueDate: '2025-01-16',
        dueTime: '09:00',
        order: 2,
      });
      const p2Early = createTestTask({
        id: 'p2-early',
        priority: 'p2',
        dueDate: '2025-01-16',
        dueTime: '10:00',
        order: 3,
      });

      useTaskStore.setState({
        tasks: {
          'p2-notime': p2NoTime,
          'p1-late': p1Late,
          'p1-early': p1Early,
          'p2-early': p2Early,
        },
        taskIds: ['p2-notime', 'p1-late', 'p1-early', 'p2-early'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const tomorrowGroup = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      const taskIds = tomorrowGroup?.tasks.map((t) => t.id);

      // P1 tasks first (sorted by time), then P2 tasks (timed before untimed)
      expect(taskIds).toEqual(['p1-early', 'p1-late', 'p2-early', 'p2-notime']);
    });
  });

  describe('edge cases', () => {
    it('handles tasks with null dueDate', () => {
      const noDueDate = createTestTask({ id: 'nodate', dueDate: null, order: 0 });

      useTaskStore.setState({
        tasks: { nodate: noDueDate },
        taskIds: ['nodate'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      // Should not appear in any group
      expect(result.current.totalCount).toBe(0);
    });

    it('handles empty task store', () => {
      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.groups).toHaveLength(7);
      expect(result.current.totalCount).toBe(0);
      expect(result.current.groups.every((g) => g.isEmpty)).toBe(true);
    });

    it('handles task due at 11:59 PM appearing in correct day', () => {
      // A task with dueDate = Jan 16 and dueTime = 23:59 should be in Jan 16 group
      const lateNightTask = createTestTask({
        id: 'latenight',
        dueDate: '2025-01-16',
        dueTime: '23:59',
        order: 0,
      });

      useTaskStore.setState({
        tasks: { latenight: lateNightTask },
        taskIds: ['latenight'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      const jan16Group = result.current.groups.find((g) => g.dateKey === '2025-01-16');
      expect(jan16Group?.tasks).toHaveLength(1);
      expect(jan16Group?.tasks[0]?.id).toBe('latenight');
    });
  });

  describe('loading state', () => {
    it('returns isLoading from store', () => {
      useTaskStore.setState({ isLoading: true });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.isLoading).toBe(true);
    });

    it('returns isLoading false when hydrated', () => {
      useTaskStore.setState({ isLoading: false, isHydrated: true });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(result.current.isLoading).toBe(false);
    });
  });
});

describe('useUpcomingCount', () => {
  beforeEach(() => {
    resetStore();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2025, 0, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns correct count of upcoming tasks', () => {
    const task1 = createTestTask({ id: 'task1', dueDate: '2025-01-16', order: 0 });
    const task2 = createTestTask({ id: 'task2', dueDate: '2025-01-17', order: 1 });

    useTaskStore.setState({
      tasks: { task1, task2 },
      taskIds: ['task1', 'task2'],
    });

    const { result } = renderHook(() => useUpcomingCount());

    expect(result.current).toBe(2);
  });

  it('returns 0 when no upcoming tasks', () => {
    const { result } = renderHook(() => useUpcomingCount());

    expect(result.current).toBe(0);
  });
});
