// src/stores/viewStore.integration.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from '@testing-library/react';
import { useTaskStore } from './taskStore';
import { useViewStore, clearSearchDebounce } from './viewStore';
import {
  selectFilteredTasks,
  selectTasksGroupedByProject,
  selectTasksGroupedByTag,
} from './selectors';
import { db } from '@/lib/db';
import type { Task, ViewState } from './types';

// Helper to create a test task directly in IndexedDB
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

// Helper to create a date string (YYYY-MM-DD) in local timezone
function formatDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper to get a date relative to now
function getRelativeDate(daysFromNow: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

// Reset task store state
function resetTaskStore() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: true,
    isHydrated: false,
    hydrateError: null,
  });
}

// Reset view store state
function resetViewStore() {
  useViewStore.setState({
    currentView: 'inbox',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
  });
}

// Get current view state
function getViewState(): ViewState {
  const state = useViewStore.getState();
  return {
    currentView: state.currentView,
    searchQuery: state.searchQuery,
    selectedTags: state.selectedTags,
    selectedProject: state.selectedProject,
    dateRange: state.dateRange,
    projectsViewFilter: state.projectsViewFilter,
    tagsViewFilter: state.tagsViewFilter,
  };
}

// Get all tasks as array from task store
function getTasksArray(): Task[] {
  const state = useTaskStore.getState();
  return state.taskIds.map((id) => state.tasks[id]).filter((t): t is Task => !!t);
}

// Helper to set search query immediately (bypassing debounce for integration tests)
function setSearchQueryImmediate(query: string) {
  useViewStore.setState({ searchQuery: query });
}

describe('viewStore integration', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    resetTaskStore();
    resetViewStore();
  });

  afterEach(async () => {
    await db.tasks.clear();
    clearSearchDebounce();
    vi.restoreAllMocks();
  });

  // ==========================================================================
  // View Switching Integration Tests
  // ==========================================================================
  describe('view switching', () => {
    it('should filter tasks when switching to inbox view', async () => {
      // Setup: Create tasks with different statuses
      const inboxTask = createTestTask({ title: 'Inbox Task', status: 'inbox', order: 0 });
      const todayTask = createTestTask({ title: 'Today Task', status: 'today', order: 1 });
      await db.tasks.bulkAdd([inboxTask, todayTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Switch to inbox view
      act(() => {
        useViewStore.getState().setView('inbox');
      });

      // Verify filtering
      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('Inbox Task');
    });

    it('should filter tasks when switching to today view', async () => {
      const today = new Date();
      const inboxTask = createTestTask({ status: 'inbox', order: 0 });
      const todayTask = createTestTask({ status: 'today', order: 1 });
      const dueTodayTask = createTestTask({
        status: 'upcoming',
        dueDate: formatDate(today),
        order: 2,
      });
      await db.tasks.bulkAdd([inboxTask, todayTask, dueTodayTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('today');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState, today);

      // Should include: today status + due today
      expect(filtered).toHaveLength(2);
    });

    it('projects view shows tasks grouped by project', async () => {
      const backendTask = createTestTask({ project: 'backend', order: 0 });
      const frontendTask = createTestTask({ project: 'frontend', order: 1 });
      const noProjectTask = createTestTask({ project: null, order: 2 });
      await db.tasks.bulkAdd([backendTask, frontendTask, noProjectTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('projects');
      });

      const tasks = getTasksArray();
      const grouped = selectTasksGroupedByProject(tasks);

      expect(grouped.backend).toHaveLength(1);
      expect(grouped.frontend).toHaveLength(1);
      expect(grouped['(No Project)']).toHaveLength(1);
    });

    it('tags view shows tasks grouped by tag', async () => {
      const workTask = createTestTask({ tags: ['work'], order: 0 });
      const workUrgentTask = createTestTask({ tags: ['work', 'urgent'], order: 1 });
      const noTagsTask = createTestTask({ tags: [], order: 2 });
      await db.tasks.bulkAdd([workTask, workUrgentTask, noTagsTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('tags');
      });

      const tasks = getTasksArray();
      const grouped = selectTasksGroupedByTag(tasks);

      // workTask + workUrgentTask both have 'work' tag
      expect(grouped.work).toHaveLength(2);
      // Only workUrgentTask has 'urgent' tag
      expect(grouped.urgent).toHaveLength(1);
      // noTagsTask goes to '(No Tags)' group
      expect(grouped['(No Tags)']).toHaveLength(1);
    });
  });

  // ==========================================================================
  // Search Integration Tests
  // ==========================================================================
  describe('search integration', () => {
    it('search filter works across all views', async () => {
      const groceriesInbox = createTestTask({
        title: 'Buy groceries',
        status: 'inbox',
        order: 0,
      });
      const groceriesToday = createTestTask({
        title: 'Get groceries',
        status: 'today',
        order: 1,
      });
      const otherTask = createTestTask({
        title: 'Call mom',
        status: 'inbox',
        order: 2,
      });
      await db.tasks.bulkAdd([groceriesInbox, groceriesToday, otherTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Search in inbox view
      act(() => {
        useViewStore.getState().setView('inbox');
        setSearchQueryImmediate('groceries');
      });

      let tasks = getTasksArray();
      let viewState = getViewState();
      let filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('Buy groceries');

      // Search in 'all' view - should find both
      act(() => {
        useViewStore.getState().setView('all');
      });

      tasks = getTasksArray();
      viewState = getViewState();
      filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(2);
    });

    it('should combine search with tag filters', async () => {
      const workGroceries = createTestTask({
        title: 'Buy groceries for office',
        tags: ['work'],
        status: 'inbox',
        order: 0,
      });
      const personalGroceries = createTestTask({
        title: 'Buy groceries for home',
        tags: ['personal'],
        status: 'inbox',
        order: 1,
      });
      await db.tasks.bulkAdd([workGroceries, personalGroceries]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        setSearchQueryImmediate('groceries');
        useViewStore.getState().addTagFilter('work');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('Buy groceries for office');
    });
  });

  // ==========================================================================
  // Tag Filter Integration Tests
  // ==========================================================================
  describe('tag filter integration', () => {
    it('should filter tasks by single tag', async () => {
      const workTask = createTestTask({ tags: ['work'], status: 'inbox', order: 0 });
      const personalTask = createTestTask({ tags: ['personal'], status: 'inbox', order: 1 });
      await db.tasks.bulkAdd([workTask, personalTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().addTagFilter('work');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.tags).toContain('work');
    });

    it('should filter with AND logic for multiple tags', async () => {
      const workOnlyTask = createTestTask({ tags: ['work'], status: 'inbox', order: 0 });
      const workUrgentTask = createTestTask({
        tags: ['work', 'urgent'],
        status: 'inbox',
        order: 1,
      });
      await db.tasks.bulkAdd([workOnlyTask, workUrgentTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().addTagFilter('work');
        useViewStore.getState().addTagFilter('urgent');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      // Only workUrgentTask has both tags
      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.tags).toContain('work');
      expect(filtered[0]?.tags).toContain('urgent');
    });
  });

  // ==========================================================================
  // Project Filter Integration Tests
  // ==========================================================================
  describe('project filter integration', () => {
    it('should filter tasks by project', async () => {
      const backendTask = createTestTask({
        project: 'backend',
        status: 'inbox',
        order: 0,
      });
      const frontendTask = createTestTask({
        project: 'frontend',
        status: 'inbox',
        order: 1,
      });
      await db.tasks.bulkAdd([backendTask, frontendTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setProjectFilter('backend');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.project).toBe('backend');
    });

    it('should clear project filter', async () => {
      const backendTask = createTestTask({
        project: 'backend',
        status: 'inbox',
        order: 0,
      });
      const frontendTask = createTestTask({
        project: 'frontend',
        status: 'inbox',
        order: 1,
      });
      await db.tasks.bulkAdd([backendTask, frontendTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Set filter then clear it
      act(() => {
        useViewStore.getState().setProjectFilter('backend');
        useViewStore.getState().setProjectFilter(null);
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(2);
    });
  });

  // ==========================================================================
  // Combined Filters Integration Tests
  // ==========================================================================
  describe('combined filters', () => {
    it('should combine view, search, tags, and project filters', async () => {
      const matchingTask = createTestTask({
        title: 'Fix backend bug',
        project: 'backend',
        tags: ['work', 'urgent'],
        status: 'inbox',
        order: 0,
      });
      const wrongProjectTask = createTestTask({
        title: 'Fix frontend bug',
        project: 'frontend',
        tags: ['work', 'urgent'],
        status: 'inbox',
        order: 1,
      });
      const wrongTagsTask = createTestTask({
        title: 'Fix backend feature',
        project: 'backend',
        tags: ['work'],
        status: 'inbox',
        order: 2,
      });
      const wrongStatusTask = createTestTask({
        title: 'Fix backend bug later',
        project: 'backend',
        tags: ['work', 'urgent'],
        status: 'someday',
        order: 3,
      });
      await db.tasks.bulkAdd([matchingTask, wrongProjectTask, wrongTagsTask, wrongStatusTask]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('inbox');
        setSearchQueryImmediate('bug');
        useViewStore.getState().setProjectFilter('backend');
        useViewStore.getState().addTagFilter('work');
        useViewStore.getState().addTagFilter('urgent');
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('Fix backend bug');
    });

    it('should clear all filters while preserving view', async () => {
      const task1 = createTestTask({ status: 'done', order: 0 });
      const task2 = createTestTask({ status: 'done', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Set view and filters
      act(() => {
        useViewStore.getState().setView('all');
        setSearchQueryImmediate('test');
        useViewStore.getState().addTagFilter('work');
        useViewStore.getState().setProjectFilter('backend');
      });

      // Clear all filters
      act(() => {
        useViewStore.getState().clearAllFilters();
      });

      const state = useViewStore.getState();
      expect(state.currentView).toBe('all'); // Preserved
      expect(state.searchQuery).toBe('');
      expect(state.selectedTags).toEqual([]);
      expect(state.selectedProject).toBeNull();
    });
  });

  // ==========================================================================
  // Date Range Integration Tests
  // ==========================================================================
  describe('date range integration', () => {
    it('should use custom date range for upcoming view', async () => {
      const fourteenDays = getRelativeDate(14);

      const withinDefaultRange = createTestTask({
        title: 'Soon',
        status: 'inbox',
        dueDate: formatDate(getRelativeDate(5)),
        order: 0,
      });
      const outsideDefaultRange = createTestTask({
        title: 'Later',
        status: 'inbox',
        dueDate: formatDate(getRelativeDate(10)),
        order: 1,
      });
      await db.tasks.bulkAdd([withinDefaultRange, outsideDefaultRange]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Default 7-day range
      act(() => {
        useViewStore.getState().setView('upcoming');
      });

      let tasks = getTasksArray();
      let viewState = getViewState();
      let filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('Soon');

      // Custom 14-day range
      act(() => {
        useViewStore.getState().setDateRange({ start: new Date(), end: fourteenDays });
      });

      tasks = getTasksArray();
      viewState = getViewState();
      filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(2);
    });
  });

  // ==========================================================================
  // Task Creation/Update Integration Tests
  // ==========================================================================
  describe('task mutations integration', () => {
    it('should reflect new tasks in filtered results', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('inbox');
      });

      // Create a new task
      await act(async () => {
        await useTaskStore.getState().createTask({ title: 'New Task', status: 'inbox' });
      });

      const tasks = getTasksArray();
      const viewState = getViewState();
      const filtered = selectFilteredTasks(tasks, viewState);

      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('New Task');
    });

    it('should reflect task updates in filtered results', async () => {
      const task = createTestTask({ title: 'Old Title', status: 'inbox', order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('inbox');
        setSearchQueryImmediate('New');
      });

      // Task should not be found initially
      let tasks = getTasksArray();
      let viewState = getViewState();
      let filtered = selectFilteredTasks(tasks, viewState);
      expect(filtered).toHaveLength(0);

      // Update the task
      await act(async () => {
        await useTaskStore.getState().updateTask(task.id, { title: 'New Title' });
      });

      // Task should now be found
      tasks = getTasksArray();
      viewState = getViewState();
      filtered = selectFilteredTasks(tasks, viewState);
      expect(filtered).toHaveLength(1);
      expect(filtered[0]?.title).toBe('New Title');
    });

    it('should remove deleted tasks from filtered results', async () => {
      const task = createTestTask({ title: 'To Delete', status: 'inbox', order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      act(() => {
        useViewStore.getState().setView('inbox');
      });

      // Task should be in results
      let tasks = getTasksArray();
      let viewState = getViewState();
      let filtered = selectFilteredTasks(tasks, viewState);
      expect(filtered).toHaveLength(1);

      // Delete the task
      await act(async () => {
        await useTaskStore.getState().deleteTask(task.id);
      });

      // Task should be removed
      tasks = getTasksArray();
      viewState = getViewState();
      filtered = selectFilteredTasks(tasks, viewState);
      expect(filtered).toHaveLength(0);
    });
  });
});
