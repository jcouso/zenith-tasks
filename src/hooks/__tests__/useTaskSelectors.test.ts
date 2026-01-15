// src/hooks/__tests__/useTaskSelectors.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import {
  useFilteredTaskList,
  useUpcomingTasks,
  useTasksByProject,
  useTasksByTag,
  useViewCounts,
  useTask,
  useAllTags,
  useAllProjects,
  useOverdueTasks,
  useViewState,
} from '../useTaskSelectors';
import type { Task } from '@/stores/types';

// Helper to create a test task
function createTestTask(overrides: Partial<Task> = {}): Task {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: 'Test Task',
    description: null,
    status: 'inbox',
    priority: 'p3',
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

// Helper to format date for dueDate field
function formatDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper to get relative date
function getRelativeDate(daysFromNow: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

// Reset stores to initial state
function resetStores() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });

  useViewStore.setState({
    currentView: 'inbox',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
  });
}

describe('useTaskSelectors hooks', () => {
  beforeEach(() => {
    resetStores();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ==========================================================================
  // useFilteredTaskList Tests
  // ==========================================================================
  describe('useFilteredTaskList', () => {
    it('should return filtered tasks based on current view', () => {
      const task1 = createTestTask({ id: 'task-1', status: 'inbox', order: 0 });
      const task2 = createTestTask({ id: 'task-2', status: 'today', order: 1 });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2 },
        taskIds: ['task-1', 'task-2'],
      });

      const { result } = renderHook(() => useFilteredTaskList());

      // Default view is inbox
      expect(result.current).toHaveLength(1);
      expect(result.current[0]?.id).toBe('task-1');
    });

    it('should update when view changes', () => {
      const task1 = createTestTask({ id: 'task-1', status: 'inbox', order: 0 });
      const task2 = createTestTask({ id: 'task-2', status: 'today', order: 1 });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2 },
        taskIds: ['task-1', 'task-2'],
      });

      const { result, rerender } = renderHook(() => useFilteredTaskList());

      expect(result.current).toHaveLength(1);
      expect(result.current[0]?.status).toBe('inbox');

      act(() => {
        useViewStore.getState().setView('today');
      });

      rerender();

      expect(result.current).toHaveLength(1);
      expect(result.current[0]?.status).toBe('today');
    });

    it('should apply search filter', () => {
      const task1 = createTestTask({ id: 'task-1', title: 'Buy groceries', status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', title: 'Call mom', status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2 },
        taskIds: ['task-1', 'task-2'],
      });

      useViewStore.setState({ searchQuery: 'groceries' });

      const { result } = renderHook(() => useFilteredTaskList());

      expect(result.current).toHaveLength(1);
      expect(result.current[0]?.title).toBe('Buy groceries');
    });
  });

  // ==========================================================================
  // useUpcomingTasks Tests
  // ==========================================================================
  describe('useUpcomingTasks', () => {
    it('should return tasks grouped by date', () => {
      const twoDays = getRelativeDate(2);
      const threeDays = getRelativeDate(3);

      const task1 = createTestTask({ id: 'task-1', dueDate: formatDate(twoDays), status: 'inbox' });
      const task2 = createTestTask({
        id: 'task-2',
        dueDate: formatDate(threeDays),
        status: 'inbox',
      });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2 },
        taskIds: ['task-1', 'task-2'],
      });

      const { result } = renderHook(() => useUpcomingTasks());

      expect(Object.keys(result.current)).toHaveLength(2);
      expect(result.current[formatDate(twoDays) as keyof typeof result.current]).toHaveLength(1);
      expect(result.current[formatDate(threeDays) as keyof typeof result.current]).toHaveLength(1);
    });
  });

  // ==========================================================================
  // useTasksByProject Tests
  // ==========================================================================
  describe('useTasksByProject', () => {
    it('should return tasks grouped by project', () => {
      const task1 = createTestTask({ id: 'task-1', project: 'backend', status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', project: 'frontend', status: 'inbox' });
      const task3 = createTestTask({ id: 'task-3', project: 'backend', status: 'inbox' });
      const task4 = createTestTask({ id: 'task-4', project: null, status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2, 'task-3': task3, 'task-4': task4 },
        taskIds: ['task-1', 'task-2', 'task-3', 'task-4'],
      });

      const { result } = renderHook(() => useTasksByProject());

      expect(result.current.backend).toHaveLength(2);
      expect(result.current.frontend).toHaveLength(1);
      expect(result.current['(No Project)']).toHaveLength(1);
    });
  });

  // ==========================================================================
  // useTasksByTag Tests
  // ==========================================================================
  describe('useTasksByTag', () => {
    it('should return tasks grouped by tag', () => {
      const task1 = createTestTask({ id: 'task-1', tags: ['work', 'urgent'], status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', tags: ['work'], status: 'inbox' });
      const task3 = createTestTask({ id: 'task-3', tags: [], status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2, 'task-3': task3 },
        taskIds: ['task-1', 'task-2', 'task-3'],
      });

      const { result } = renderHook(() => useTasksByTag());

      expect(result.current.work).toHaveLength(2);
      expect(result.current.urgent).toHaveLength(1);
      expect(result.current['(No Tags)']).toHaveLength(1);
    });
  });

  // ==========================================================================
  // useViewCounts Tests
  // ==========================================================================
  describe('useViewCounts', () => {
    it('should return accurate counts for each view', () => {
      const task1 = createTestTask({ id: 'task-1', status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', status: 'today' });
      const task3 = createTestTask({ id: 'task-3', status: 'someday' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2, 'task-3': task3 },
        taskIds: ['task-1', 'task-2', 'task-3'],
      });

      const { result } = renderHook(() => useViewCounts());

      expect(result.current.inbox).toBe(1);
      expect(result.current.today).toBe(1);
      expect(result.current.someday).toBe(1);
      expect(result.current.all).toBe(3);
    });

    it('should update when tasks change', () => {
      const task1 = createTestTask({ id: 'task-1', status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1 },
        taskIds: ['task-1'],
      });

      const { result, rerender } = renderHook(() => useViewCounts());

      expect(result.current.inbox).toBe(1);

      const task2 = createTestTask({ id: 'task-2', status: 'inbox' });

      act(() => {
        useTaskStore.setState({
          tasks: { 'task-1': task1, 'task-2': task2 },
          taskIds: ['task-1', 'task-2'],
        });
      });

      rerender();

      expect(result.current.inbox).toBe(2);
    });
  });

  // ==========================================================================
  // useTask Tests
  // ==========================================================================
  describe('useTask', () => {
    it('should return task by ID', () => {
      const task = createTestTask({ id: 'task-1', title: 'Test Task' });

      useTaskStore.setState({
        tasks: { 'task-1': task },
        taskIds: ['task-1'],
      });

      const { result } = renderHook(() => useTask('task-1'));

      expect(result.current).toBe(task);
      expect(result.current?.title).toBe('Test Task');
    });

    it('should return undefined for non-existent task', () => {
      const { result } = renderHook(() => useTask('non-existent'));

      expect(result.current).toBeUndefined();
    });

    it('should update when specific task changes', () => {
      const task = createTestTask({ id: 'task-1', title: 'Original Title' });

      useTaskStore.setState({
        tasks: { 'task-1': task },
        taskIds: ['task-1'],
      });

      const { result, rerender } = renderHook(() => useTask('task-1'));

      expect(result.current?.title).toBe('Original Title');

      const updatedTask = { ...task, title: 'Updated Title' };

      act(() => {
        useTaskStore.setState({
          tasks: { 'task-1': updatedTask },
          taskIds: ['task-1'],
        });
      });

      rerender();

      expect(result.current?.title).toBe('Updated Title');
    });
  });

  // ==========================================================================
  // useAllTags Tests
  // ==========================================================================
  describe('useAllTags', () => {
    it('should return sorted unique tags', () => {
      const task1 = createTestTask({ id: 'task-1', tags: ['zebra', 'apple'], status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', tags: ['apple', 'banana'], status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2 },
        taskIds: ['task-1', 'task-2'],
      });

      const { result } = renderHook(() => useAllTags());

      expect(result.current).toEqual(['apple', 'banana', 'zebra']);
    });
  });

  // ==========================================================================
  // useAllProjects Tests
  // ==========================================================================
  describe('useAllProjects', () => {
    it('should return sorted unique projects', () => {
      const task1 = createTestTask({ id: 'task-1', project: 'zebra', status: 'inbox' });
      const task2 = createTestTask({ id: 'task-2', project: 'apple', status: 'inbox' });
      const task3 = createTestTask({ id: 'task-3', project: 'apple', status: 'inbox' });
      const task4 = createTestTask({ id: 'task-4', project: null, status: 'inbox' });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2, 'task-3': task3, 'task-4': task4 },
        taskIds: ['task-1', 'task-2', 'task-3', 'task-4'],
      });

      const { result } = renderHook(() => useAllProjects());

      expect(result.current).toEqual(['apple', 'zebra']);
    });
  });

  // ==========================================================================
  // useOverdueTasks Tests
  // ==========================================================================
  describe('useOverdueTasks', () => {
    it('should return overdue tasks sorted by date', () => {
      const yesterday = getRelativeDate(-1);
      const twoDaysAgo = getRelativeDate(-2);
      const tomorrow = getRelativeDate(1);

      const task1 = createTestTask({
        id: 'task-1',
        dueDate: formatDate(yesterday),
        status: 'inbox',
      });
      const task2 = createTestTask({
        id: 'task-2',
        dueDate: formatDate(twoDaysAgo),
        status: 'inbox',
      });
      const task3 = createTestTask({
        id: 'task-3',
        dueDate: formatDate(tomorrow),
        status: 'inbox',
      });

      useTaskStore.setState({
        tasks: { 'task-1': task1, 'task-2': task2, 'task-3': task3 },
        taskIds: ['task-1', 'task-2', 'task-3'],
      });

      const { result } = renderHook(() => useOverdueTasks());

      expect(result.current).toHaveLength(2);
      // Should be sorted by date ascending (oldest first)
      expect(result.current[0]?.id).toBe('task-2');
      expect(result.current[1]?.id).toBe('task-1');
    });
  });

  // ==========================================================================
  // useViewState Tests
  // ==========================================================================
  describe('useViewState', () => {
    it('should return current view state', () => {
      useViewStore.setState({
        currentView: 'today',
        searchQuery: 'test',
        selectedTags: ['work'],
        selectedProject: 'backend',
        dateRange: null,
      });

      const { result } = renderHook(() => useViewState());

      expect(result.current.currentView).toBe('today');
      expect(result.current.searchQuery).toBe('test');
      expect(result.current.selectedTags).toEqual(['work']);
      expect(result.current.selectedProject).toBe('backend');
      expect(result.current.dateRange).toBeNull();
    });

    it('should update when view state changes', () => {
      const { result, rerender } = renderHook(() => useViewState());

      expect(result.current.currentView).toBe('inbox');

      act(() => {
        useViewStore.getState().setView('completed');
      });

      rerender();

      expect(result.current.currentView).toBe('completed');
    });
  });
});
