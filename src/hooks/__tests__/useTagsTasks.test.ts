// src/hooks/__tests__/useTagsTasks.test.ts

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import { useTagsTasks, useTagsCount, useTaggedTaskCount } from '../useTagsTasks';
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
    currentView: 'tags',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
    projectsViewFilter: { type: 'all' },
    tagsViewFilter: { type: 'all' },
  });
}

describe('useTagsTasks', () => {
  beforeEach(() => {
    resetStores();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('allTags extraction', () => {
    it('extracts all unique tags from tasks', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'] });
      const task2 = createTestTask({ id: 't2', tags: ['home', 'work'] });
      const task3 = createTestTask({ id: 't3', tags: ['personal'] });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2, t3: task3 },
        taskIds: ['t1', 't2', 't3'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.allTags).toHaveLength(4);
      expect(result.current.allTags.map((t) => t.canonical)).toEqual([
        'home',
        'personal',
        'urgent',
        'work',
      ]);
    });

    it('returns empty array for empty tasks', () => {
      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.allTags).toEqual([]);
    });

    it('excludes archived tasks from tag extraction', () => {
      const activeTask = createTestTask({ id: 't1', tags: ['active-tag'], status: 'inbox' });
      const archivedTask = createTestTask({ id: 't2', tags: ['archived-tag'], status: 'archived' });

      useTaskStore.setState({
        tasks: { t1: activeTask, t2: archivedTask },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.allTags.map((t) => t.canonical)).toEqual(['active-tag']);
    });
  });

  describe('tag counts', () => {
    it('correctly counts tasks per tag', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'] });
      const task2 = createTestTask({ id: 't2', tags: ['work', 'home'] });
      const task3 = createTestTask({ id: 't3', tags: ['work'] });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2, t3: task3 },
        taskIds: ['t1', 't2', 't3'],
      });

      const { result } = renderHook(() => useTagsTasks());

      const workTag = result.current.allTags.find((t) => t.canonical === 'work');
      const homeTag = result.current.allTags.find((t) => t.canonical === 'home');

      expect(workTag?.count).toBe(3);
      expect(homeTag?.count).toBe(1);
    });
  });

  describe('tag selection', () => {
    it('toggles tag selection - adds tag when not selected', () => {
      const task = createTestTask({ id: 't1', tags: ['work'] });

      useTaskStore.setState({
        tasks: { t1: task },
        taskIds: ['t1'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.selectedTags).toEqual([]);
      expect(result.current.isTagSelected('work')).toBe(false);

      // Toggle tag using viewStore action
      act(() => {
        useViewStore.getState().toggleTagInFilter('work');
      });

      // Re-render hook to get updated state
      const { result: result2 } = renderHook(() => useTagsTasks());

      expect(result2.current.selectedTags).toEqual(['work']);
      expect(result2.current.isTagSelected('work')).toBe(true);
    });

    it('toggles tag selection - removes tag when selected', () => {
      const task = createTestTask({ id: 't1', tags: ['work'] });

      useTaskStore.setState({
        tasks: { t1: task },
        taskIds: ['t1'],
      });

      // Start with tag selected
      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.selectedTags).toEqual(['work']);
      expect(result.current.isTagSelected('work')).toBe(true);

      // Toggle to deselect
      act(() => {
        useViewStore.getState().toggleTagInFilter('work');
      });

      const { result: result2 } = renderHook(() => useTagsTasks());

      expect(result2.current.selectedTags).toEqual([]);
      expect(result2.current.isTagSelected('work')).toBe(false);
    });

    it('clears all selected tags', () => {
      const task = createTestTask({ id: 't1', tags: ['work', 'urgent'] });

      useTaskStore.setState({
        tasks: { t1: task },
        taskIds: ['t1'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work', 'urgent'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.selectedTags).toEqual(['work', 'urgent']);

      act(() => {
        useViewStore.getState().clearTagsViewFilter();
      });

      const { result: result2 } = renderHook(() => useTagsTasks());

      expect(result2.current.selectedTags).toEqual([]);
      expect(result2.current.filter.type).toBe('all');
    });
  });

  describe('single tag filtering', () => {
    it('filters tasks by single selected tag', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'], order: 1 });
      const task2 = createTestTask({ id: 't2', tags: ['home'], order: 2 });
      const task3 = createTestTask({ id: 't3', tags: ['work'], order: 3 });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2, t3: task3 },
        taskIds: ['t1', 't2', 't3'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.isFiltering).toBe(true);
      expect(result.current.filteredTasks.map((t) => t.id)).toEqual(['t1', 't3']);
    });
  });

  describe('multi-tag intersection filtering', () => {
    it('filters tasks using AND logic - returns tasks with ALL selected tags', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'], order: 1 });
      const task2 = createTestTask({ id: 't2', tags: ['work'], order: 2 });
      const task3 = createTestTask({ id: 't3', tags: ['work', 'urgent', 'important'], order: 3 });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2, t3: task3 },
        taskIds: ['t1', 't2', 't3'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work', 'urgent'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.isFiltering).toBe(true);
      expect(result.current.filteredTasks.map((t) => t.id)).toEqual(['t1', 't3']);
    });

    it('returns empty array when no tasks match all selected tags', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work'] });
      const task2 = createTestTask({ id: 't2', tags: ['urgent'] });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2 },
        taskIds: ['t1', 't2'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work', 'urgent'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.filteredTasks).toEqual([]);
    });
  });

  describe('grouped tasks', () => {
    it('groups tasks by tag with tasks appearing in multiple groups', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'], order: 1 });
      const task2 = createTestTask({ id: 't2', tags: ['home'], order: 2 });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2 },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.filteredGroups).toHaveLength(3); // home, urgent, work

      const workGroup = result.current.filteredGroups.find((g) => g.tagKey === 'work');
      const urgentGroup = result.current.filteredGroups.find((g) => g.tagKey === 'urgent');
      const homeGroup = result.current.filteredGroups.find((g) => g.tagKey === 'home');

      // task1 should appear in both work and urgent groups
      expect(workGroup?.tasks.map((t) => t.id)).toContain('t1');
      expect(urgentGroup?.tasks.map((t) => t.id)).toContain('t1');
      expect(homeGroup?.tasks.map((t) => t.id)).toEqual(['t2']);
    });

    it('excludes untagged tasks from regular tag groups', () => {
      const taggedTask = createTestTask({ id: 't1', tags: ['work'], order: 1 });
      const untaggedTask = createTestTask({ id: 't2', tags: [], order: 2 });

      useTaskStore.setState({
        tasks: { t1: taggedTask, t2: untaggedTask },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      const workGroup = result.current.filteredGroups.find((g) => g.tagKey === 'work');

      // Untagged task should not be in work group
      expect(workGroup?.tasks.map((t) => t.id)).toEqual(['t1']);
    });

    it('places untagged tasks in NO_TAGS group', () => {
      const taggedTask = createTestTask({ id: 't1', tags: ['work'], order: 1 });
      const untaggedTask1 = createTestTask({ id: 't2', tags: [], order: 2 });
      const untaggedTask2 = createTestTask({ id: 't3', tags: [], order: 3 });

      useTaskStore.setState({
        tasks: { t1: taggedTask, t2: untaggedTask1, t3: untaggedTask2 },
        taskIds: ['t1', 't2', 't3'],
      });

      const { result } = renderHook(() => useTagsTasks());

      const noTagsGroup = result.current.filteredGroups.find((g) => g.tagKey === '__NO_TAGS__');

      expect(noTagsGroup).toBeDefined();
      expect(noTagsGroup?.tasks.map((t) => t.id)).toEqual(['t2', 't3']);
    });

    it('excludes archived tasks from groups', () => {
      const activeTask = createTestTask({ id: 't1', tags: ['work'], status: 'inbox' });
      const archivedTask = createTestTask({ id: 't2', tags: ['work'], status: 'archived' });

      useTaskStore.setState({
        tasks: { t1: activeTask, t2: archivedTask },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      const workGroup = result.current.filteredGroups.find((g) => g.tagKey === 'work');

      expect(workGroup?.tasks).toHaveLength(1);
      expect(workGroup?.tasks[0]!.id).toBe('t1');
    });
  });

  describe('untagged count', () => {
    it('returns correct count of untagged tasks', () => {
      const taggedTask = createTestTask({ id: 't1', tags: ['work'] });
      const untaggedTask1 = createTestTask({ id: 't2', tags: [] });
      const untaggedTask2 = createTestTask({ id: 't3', tags: [] });

      useTaskStore.setState({
        tasks: { t1: taggedTask, t2: untaggedTask1, t3: untaggedTask2 },
        taskIds: ['t1', 't2', 't3'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.untaggedCount).toBe(2);
    });

    it('excludes archived tasks from untagged count', () => {
      const untaggedActive = createTestTask({ id: 't1', tags: [], status: 'inbox' });
      const untaggedArchived = createTestTask({ id: 't2', tags: [], status: 'archived' });

      useTaskStore.setState({
        tasks: { t1: untaggedActive, t2: untaggedArchived },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.untaggedCount).toBe(1);
    });
  });

  describe('isFiltering state', () => {
    it('returns false when filter type is all', () => {
      const task = createTestTask({ id: 't1', tags: ['work'] });

      useTaskStore.setState({
        tasks: { t1: task },
        taskIds: ['t1'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'all' },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.isFiltering).toBe(false);
    });

    it('returns true when filter type is selected with tags', () => {
      const task = createTestTask({ id: 't1', tags: ['work'] });

      useTaskStore.setState({
        tasks: { t1: task },
        taskIds: ['t1'],
      });

      useViewStore.setState({
        tagsViewFilter: { type: 'selected', tags: ['work'] },
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.isFiltering).toBe(true);
    });
  });

  describe('loading state', () => {
    it('returns isLoading from task store', () => {
      useTaskStore.setState({ isLoading: true });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.isLoading).toBe(true);
    });
  });

  describe('total count', () => {
    it('calculates total count across filtered groups', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work'] });
      const task2 = createTestTask({ id: 't2', tags: ['home'] });
      const task3 = createTestTask({ id: 't3', tags: [] });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2, t3: task3 },
        taskIds: ['t1', 't2', 't3'],
      });

      const { result } = renderHook(() => useTagsTasks());

      // Total count includes tasks in all groups
      // Note: totalCount is sum of group counts, not unique tasks
      expect(result.current.totalCount).toBe(3);
    });
  });

  describe('tag count', () => {
    it('returns count of unique tags', () => {
      const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'] });
      const task2 = createTestTask({ id: 't2', tags: ['home'] });

      useTaskStore.setState({
        tasks: { t1: task1, t2: task2 },
        taskIds: ['t1', 't2'],
      });

      const { result } = renderHook(() => useTagsTasks());

      expect(result.current.tagCount).toBe(3);
    });
  });
});

describe('useTagsCount', () => {
  beforeEach(() => {
    resetStores();
  });

  it('returns count of unique tags', () => {
    const task1 = createTestTask({ id: 't1', tags: ['work', 'urgent'] });
    const task2 = createTestTask({ id: 't2', tags: ['home'] });

    useTaskStore.setState({
      tasks: { t1: task1, t2: task2 },
      taskIds: ['t1', 't2'],
    });

    const { result } = renderHook(() => useTagsCount());

    expect(result.current).toBe(3);
  });

  it('returns 0 when no tags exist', () => {
    const { result } = renderHook(() => useTagsCount());

    expect(result.current).toBe(0);
  });
});

describe('useTaggedTaskCount', () => {
  beforeEach(() => {
    resetStores();
  });

  it('returns count of tasks with at least one tag', () => {
    const taggedTask1 = createTestTask({ id: 't1', tags: ['work'] });
    const taggedTask2 = createTestTask({ id: 't2', tags: ['home', 'urgent'] });
    const untaggedTask = createTestTask({ id: 't3', tags: [] });

    useTaskStore.setState({
      tasks: { t1: taggedTask1, t2: taggedTask2, t3: untaggedTask },
      taskIds: ['t1', 't2', 't3'],
    });

    const { result } = renderHook(() => useTaggedTaskCount());

    expect(result.current).toBe(2);
  });

  it('returns 0 when no tasks have tags', () => {
    const untaggedTask = createTestTask({ id: 't1', tags: [] });

    useTaskStore.setState({
      tasks: { t1: untaggedTask },
      taskIds: ['t1'],
    });

    const { result } = renderHook(() => useTaggedTaskCount());

    expect(result.current).toBe(0);
  });

  it('excludes archived tasks', () => {
    const activeTagged = createTestTask({ id: 't1', tags: ['work'], status: 'inbox' });
    const archivedTagged = createTestTask({ id: 't2', tags: ['work'], status: 'archived' });

    useTaskStore.setState({
      tasks: { t1: activeTagged, t2: archivedTagged },
      taskIds: ['t1', 't2'],
    });

    const { result } = renderHook(() => useTaggedTaskCount());

    expect(result.current).toBe(1);
  });
});
