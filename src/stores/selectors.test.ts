// src/stores/selectors.test.ts
import { describe, it, expect } from 'vitest';
import {
  toDateString,
  matchesSearch,
  matchesTags,
  matchesProject,
  isOverdue,
  isDueToday,
  isDueInRange,
  selectInboxTasks,
  selectTodayTasks,
  selectUpcomingTasks,
  selectSomedayTasks,
  selectCompletedTasks,
  selectAllTasks,
  selectTasksByProject,
  selectTasksByTags,
  selectUpcomingTasksGrouped,
  selectTasksGroupedByProject,
  selectTasksGroupedByTag,
  selectAllTagsFromTasks,
  selectAllProjectsFromTasks,
  selectFilteredTasks,
} from './selectors';
import type { Task, ViewState, DateString } from './types';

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

// Helper to create a date string (YYYY-MM-DD) using local timezone
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper to get a date relative to now (at start of day for consistency)
function getRelativeDate(daysFromNow: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0); // Start of day in local timezone
  date.setDate(date.getDate() + daysFromNow);
  return date;
}

// Helper to get today at start of day
function getToday(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

describe('selectors', () => {
  // ==========================================================================
  // Utility Functions
  // ==========================================================================
  describe('toDateString', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date('2025-01-15T10:30:00Z');
      const result = toDateString(date);
      expect(result).toBe('2025-01-15');
    });

    it('should handle timezone correctly', () => {
      const date = new Date('2025-12-31T23:59:59Z');
      const result = toDateString(date);
      // Note: result depends on local timezone, but should be consistent
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  // ==========================================================================
  // matchesSearch Tests
  // ==========================================================================
  describe('matchesSearch', () => {
    it('matchesSearch returns true for title match', () => {
      const task = createTestTask({ title: 'Buy groceries' });
      expect(matchesSearch(task, 'groceries')).toBe(true);
    });

    it('matchesSearch returns true for description match', () => {
      const task = createTestTask({
        title: 'Task',
        description: 'Remember to buy milk and eggs',
      });
      expect(matchesSearch(task, 'milk')).toBe(true);
    });

    it('matchesSearch returns true for notes match', () => {
      const task = createTestTask({
        title: 'Task',
        notes: [
          { id: '1', content: 'First note about shopping', createdAt: new Date().toISOString() },
          { id: '2', content: 'Second note', createdAt: new Date().toISOString() },
        ],
      });
      expect(matchesSearch(task, 'shopping')).toBe(true);
    });

    it('matchesSearch is case insensitive', () => {
      const task = createTestTask({ title: 'buy groceries' });
      expect(matchesSearch(task, 'GROCERIES')).toBe(true);
      expect(matchesSearch(task, 'GrOcErIeS')).toBe(true);
    });

    it('matchesSearch returns false for no match', () => {
      const task = createTestTask({
        title: 'Buy groceries',
        description: 'Get milk',
        notes: [{ id: '1', content: 'From the store', createdAt: new Date().toISOString() }],
      });
      expect(matchesSearch(task, 'computer')).toBe(false);
    });

    it('should return true for empty query', () => {
      const task = createTestTask({ title: 'Any task' });
      expect(matchesSearch(task, '')).toBe(true);
      expect(matchesSearch(task, '   ')).toBe(true);
    });

    it('should match partial words', () => {
      const task = createTestTask({ title: 'Buy groceries today' });
      expect(matchesSearch(task, 'grocer')).toBe(true);
    });
  });

  // ==========================================================================
  // matchesTags Tests
  // ==========================================================================
  describe('matchesTags', () => {
    it('matchesTags returns true when task has all specified tags', () => {
      const task = createTestTask({ tags: ['work', 'urgent', 'meeting'] });
      expect(matchesTags(task, ['work'])).toBe(true);
      expect(matchesTags(task, ['work', 'urgent'])).toBe(true);
    });

    it('matchesTags returns false when task missing a tag', () => {
      const task = createTestTask({ tags: ['work'] });
      expect(matchesTags(task, ['work', 'urgent'])).toBe(false);
    });

    it('matchesTags returns true for empty filter', () => {
      const task = createTestTask({ tags: ['work'] });
      expect(matchesTags(task, [])).toBe(true);

      const taskNoTags = createTestTask({ tags: [] });
      expect(matchesTags(taskNoTags, [])).toBe(true);
    });

    it('should return false when task has no tags but filter has tags', () => {
      const task = createTestTask({ tags: [] });
      expect(matchesTags(task, ['work'])).toBe(false);
    });
  });

  // ==========================================================================
  // matchesProject Tests
  // ==========================================================================
  describe('matchesProject', () => {
    it('matchesProject returns true for matching project', () => {
      const task = createTestTask({ project: 'backend' });
      expect(matchesProject(task, 'backend')).toBe(true);
    });

    it('matchesProject returns true when filter is null', () => {
      const task = createTestTask({ project: 'backend' });
      expect(matchesProject(task, null)).toBe(true);

      const taskNoProject = createTestTask({ project: null });
      expect(matchesProject(taskNoProject, null)).toBe(true);
    });

    it('should return false for non-matching project', () => {
      const task = createTestTask({ project: 'backend' });
      expect(matchesProject(task, 'frontend')).toBe(false);
    });

    it('should return false when task has no project but filter has project', () => {
      const task = createTestTask({ project: null });
      expect(matchesProject(task, 'backend')).toBe(false);
    });
  });

  // ==========================================================================
  // isOverdue Tests
  // ==========================================================================
  describe('isOverdue', () => {
    it('isOverdue returns true for past due date', () => {
      const yesterday = getRelativeDate(-1);
      const task = createTestTask({
        dueDate: formatDate(yesterday),
        status: 'inbox',
      });
      expect(isOverdue(task, new Date())).toBe(true);
    });

    it('isOverdue returns false for today', () => {
      const today = getToday();
      const task = createTestTask({
        dueDate: formatDate(today),
        status: 'inbox',
      });
      expect(isOverdue(task, today)).toBe(false);
    });

    it('isOverdue returns false for completed tasks', () => {
      const yesterday = getRelativeDate(-1);
      const task = createTestTask({
        dueDate: formatDate(yesterday),
        status: 'done',
        completedAt: new Date().toISOString(),
      });
      expect(isOverdue(task, new Date())).toBe(false);
    });

    it('isOverdue returns false for tasks without due date', () => {
      const task = createTestTask({
        dueDate: null,
        status: 'inbox',
      });
      expect(isOverdue(task, new Date())).toBe(false);
    });

    it('isOverdue returns false for archived tasks', () => {
      const yesterday = getRelativeDate(-1);
      const task = createTestTask({
        dueDate: formatDate(yesterday),
        status: 'archived',
      });
      expect(isOverdue(task, new Date())).toBe(false);
    });

    it('should return false for future due dates', () => {
      const tomorrow = getRelativeDate(1);
      const task = createTestTask({
        dueDate: formatDate(tomorrow),
        status: 'inbox',
      });
      expect(isOverdue(task, new Date())).toBe(false);
    });
  });

  // ==========================================================================
  // isDueToday Tests
  // ==========================================================================
  describe('isDueToday', () => {
    it('isDueToday returns true for task due today', () => {
      const today = getToday();
      const task = createTestTask({
        dueDate: formatDate(today),
      });
      expect(isDueToday(task, today)).toBe(true);
    });

    it('isDueToday returns false for task due tomorrow', () => {
      const today = getToday();
      const tomorrow = getRelativeDate(1);
      const task = createTestTask({
        dueDate: formatDate(tomorrow),
      });
      expect(isDueToday(task, today)).toBe(false);
    });

    it('should return false for tasks without due date', () => {
      const task = createTestTask({ dueDate: null });
      expect(isDueToday(task, new Date())).toBe(false);
    });

    it('should return false for yesterday', () => {
      const yesterday = getRelativeDate(-1);
      const task = createTestTask({
        dueDate: formatDate(yesterday),
      });
      expect(isDueToday(task, new Date())).toBe(false);
    });
  });

  // ==========================================================================
  // isDueInRange Tests
  // ==========================================================================
  describe('isDueInRange', () => {
    it('isDueInRange returns true for task within range', () => {
      const now = new Date();
      const threeDaysFromNow = getRelativeDate(3);
      const task = createTestTask({
        dueDate: formatDate(threeDaysFromNow),
      });
      expect(isDueInRange(task, now, getRelativeDate(7))).toBe(true);
    });

    it('isDueInRange returns false for task outside range', () => {
      const now = new Date();
      const tenDaysFromNow = getRelativeDate(10);
      const task = createTestTask({
        dueDate: formatDate(tenDaysFromNow),
      });
      expect(isDueInRange(task, now, getRelativeDate(7))).toBe(false);
    });

    it('should return false for tasks without due date', () => {
      const task = createTestTask({ dueDate: null });
      expect(isDueInRange(task, new Date(), getRelativeDate(7))).toBe(false);
    });

    it('should exclude start date (exclusive start)', () => {
      const today = new Date();
      const task = createTestTask({
        dueDate: formatDate(today),
      });
      // Start is today, so today should be excluded
      expect(isDueInRange(task, today, getRelativeDate(7))).toBe(false);
    });

    it('should include end date (inclusive end)', () => {
      const sevenDaysFromNow = getRelativeDate(7);
      const task = createTestTask({
        dueDate: formatDate(sevenDaysFromNow),
      });
      expect(isDueInRange(task, new Date(), sevenDaysFromNow)).toBe(true);
    });
  });

  // ==========================================================================
  // selectInboxTasks Tests
  // ==========================================================================
  describe('selectInboxTasks', () => {
    it('should return only inbox tasks', () => {
      const tasks = [
        createTestTask({ status: 'inbox', order: 0 }),
        createTestTask({ status: 'today', order: 1 }),
        createTestTask({ status: 'inbox', order: 2 }),
      ];

      const result = selectInboxTasks(tasks);
      expect(result).toHaveLength(2);
      expect(result.every((t) => t.status === 'inbox')).toBe(true);
    });

    it('should sort by order', () => {
      const tasks = [
        createTestTask({ title: 'Second', status: 'inbox', order: 1 }),
        createTestTask({ title: 'First', status: 'inbox', order: 0 }),
        createTestTask({ title: 'Third', status: 'inbox', order: 2 }),
      ];

      const result = selectInboxTasks(tasks);
      expect(result[0]?.title).toBe('First');
      expect(result[1]?.title).toBe('Second');
      expect(result[2]?.title).toBe('Third');
    });
  });

  // ==========================================================================
  // selectTodayTasks Tests
  // ==========================================================================
  describe('selectTodayTasks', () => {
    it('should include tasks with status today', () => {
      const tasks = [createTestTask({ status: 'today', order: 0 })];
      const result = selectTodayTasks(tasks, new Date());
      expect(result).toHaveLength(1);
    });

    it('should include tasks due today', () => {
      const today = new Date();
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(today),
          order: 0,
        }),
      ];
      const result = selectTodayTasks(tasks, today);
      expect(result).toHaveLength(1);
    });

    it('should include overdue tasks', () => {
      const yesterday = getRelativeDate(-1);
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(yesterday),
          order: 0,
        }),
      ];
      const result = selectTodayTasks(tasks, new Date());
      expect(result).toHaveLength(1);
    });

    it('selectTodayTasks returns unique tasks', () => {
      // Task with status 'today' AND due today should appear only once
      const today = new Date();
      const tasks = [
        createTestTask({
          status: 'today',
          dueDate: formatDate(today),
          order: 0,
        }),
      ];
      const result = selectTodayTasks(tasks, today);
      expect(result).toHaveLength(1);
    });

    it('should exclude archived tasks even if due today', () => {
      const today = new Date();
      const tasks = [
        createTestTask({
          status: 'archived',
          dueDate: formatDate(today),
          order: 0,
        }),
      ];
      const result = selectTodayTasks(tasks, today);
      expect(result).toHaveLength(0);
    });
  });

  // ==========================================================================
  // selectUpcomingTasks Tests
  // ==========================================================================
  describe('selectUpcomingTasks', () => {
    it('should return tasks in next 7 days by default', () => {
      const threeDaysFromNow = getRelativeDate(3);
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(threeDaysFromNow),
          order: 0,
        }),
      ];
      const result = selectUpcomingTasks(tasks, null, new Date());
      expect(result).toHaveLength(1);
    });

    it('selectUpcomingTasks accepts custom dateRange', () => {
      const fourteenDaysFromNow = getRelativeDate(14);
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(fourteenDaysFromNow),
          order: 0,
        }),
      ];
      // 14-day range should include this task
      const result = selectUpcomingTasks(
        tasks,
        { start: new Date(), end: getRelativeDate(14) },
        new Date()
      );
      expect(result).toHaveLength(1);
    });

    it('should exclude today (uses isDueInRange with exclusive start)', () => {
      const today = new Date();
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(today),
          order: 0,
        }),
      ];
      const result = selectUpcomingTasks(tasks, null, today);
      expect(result).toHaveLength(0);
    });

    it('should exclude archived tasks', () => {
      const threeDaysFromNow = getRelativeDate(3);
      const tasks = [
        createTestTask({
          status: 'archived',
          dueDate: formatDate(threeDaysFromNow),
          order: 0,
        }),
      ];
      const result = selectUpcomingTasks(tasks, null, new Date());
      expect(result).toHaveLength(0);
    });

    it('should sort by due date then order', () => {
      const twoDays = getRelativeDate(2);
      const threeDays = getRelativeDate(3);
      const tasks = [
        createTestTask({
          title: 'Later',
          status: 'inbox',
          dueDate: formatDate(threeDays),
          order: 0,
        }),
        createTestTask({
          title: 'Earlier',
          status: 'inbox',
          dueDate: formatDate(twoDays),
          order: 1,
        }),
      ];
      const result = selectUpcomingTasks(tasks, null, new Date());
      expect(result[0]?.title).toBe('Earlier');
      expect(result[1]?.title).toBe('Later');
    });
  });

  // ==========================================================================
  // selectSomedayTasks Tests
  // ==========================================================================
  describe('selectSomedayTasks', () => {
    it('should return only someday tasks', () => {
      const tasks = [
        createTestTask({ status: 'someday', order: 0 }),
        createTestTask({ status: 'inbox', order: 1 }),
        createTestTask({ status: 'someday', order: 2 }),
      ];

      const result = selectSomedayTasks(tasks);
      expect(result).toHaveLength(2);
      expect(result.every((t) => t.status === 'someday')).toBe(true);
    });
  });

  // ==========================================================================
  // selectCompletedTasks Tests
  // ==========================================================================
  describe('selectCompletedTasks', () => {
    it('should return done tasks from last 30 days', () => {
      const now = new Date();
      const tasks = [
        createTestTask({
          status: 'done',
          completedAt: now.toISOString(),
          order: 0,
        }),
      ];
      const result = selectCompletedTasks(tasks, now);
      expect(result).toHaveLength(1);
    });

    it('selectCompletedTasks uses completedAt for 30-day filter', () => {
      const now = new Date();
      const fifteenDaysAgo = new Date(now);
      fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

      // Task with old updatedAt but recent completedAt should be included
      const tasks = [
        createTestTask({
          status: 'done',
          completedAt: fifteenDaysAgo.toISOString(),
          updatedAt: new Date('2020-01-01').toISOString(), // Old updatedAt
          order: 0,
        }),
      ];
      const result = selectCompletedTasks(tasks, now);
      expect(result).toHaveLength(1);
    });

    it('should exclude tasks completed more than 30 days ago', () => {
      const now = new Date();
      const thirtyFiveDaysAgo = new Date(now);
      thirtyFiveDaysAgo.setDate(thirtyFiveDaysAgo.getDate() - 35);

      const tasks = [
        createTestTask({
          status: 'done',
          completedAt: thirtyFiveDaysAgo.toISOString(),
          order: 0,
        }),
      ];
      const result = selectCompletedTasks(tasks, now);
      expect(result).toHaveLength(0);
    });

    it('should exclude non-done tasks', () => {
      const tasks = [createTestTask({ status: 'inbox', order: 0 })];
      const result = selectCompletedTasks(tasks, new Date());
      expect(result).toHaveLength(0);
    });

    it('should sort by completedAt descending', () => {
      const now = new Date();
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);

      const tasks = [
        createTestTask({
          title: 'Older',
          status: 'done',
          completedAt: yesterday.toISOString(),
          order: 0,
        }),
        createTestTask({
          title: 'Newer',
          status: 'done',
          completedAt: now.toISOString(),
          order: 1,
        }),
      ];
      const result = selectCompletedTasks(tasks, now);
      expect(result[0]?.title).toBe('Newer');
      expect(result[1]?.title).toBe('Older');
    });
  });

  // ==========================================================================
  // selectAllTasks Tests
  // ==========================================================================
  describe('selectAllTasks', () => {
    it('should return all non-archived tasks', () => {
      const tasks = [
        createTestTask({ status: 'inbox', order: 0 }),
        createTestTask({ status: 'archived', order: 1 }),
        createTestTask({ status: 'done', order: 2 }),
      ];

      const result = selectAllTasks(tasks);
      expect(result).toHaveLength(2);
      expect(result.some((t) => t.status === 'archived')).toBe(false);
    });
  });

  // ==========================================================================
  // selectTasksByProject Tests
  // ==========================================================================
  describe('selectTasksByProject', () => {
    it('should return tasks matching project', () => {
      const tasks = [
        createTestTask({ project: 'backend', order: 0 }),
        createTestTask({ project: 'frontend', order: 1 }),
        createTestTask({ project: 'backend', order: 2 }),
      ];

      const result = selectTasksByProject(tasks, 'backend');
      expect(result).toHaveLength(2);
      expect(result.every((t) => t.project === 'backend')).toBe(true);
    });

    it('should return tasks with null project when filtering by null', () => {
      const tasks = [
        createTestTask({ project: null, order: 0 }),
        createTestTask({ project: 'backend', order: 1 }),
      ];

      const result = selectTasksByProject(tasks, null);
      expect(result).toHaveLength(1);
      expect(result[0]?.project).toBeNull();
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ project: 'backend', status: 'archived', order: 0 })];

      const result = selectTasksByProject(tasks, 'backend');
      expect(result).toHaveLength(0);
    });
  });

  // ==========================================================================
  // selectTasksByTags Tests
  // ==========================================================================
  describe('selectTasksByTags', () => {
    it('should return tasks with all specified tags (AND logic)', () => {
      const tasks = [
        createTestTask({ tags: ['work', 'urgent'], order: 0 }),
        createTestTask({ tags: ['work'], order: 1 }),
        createTestTask({ tags: ['urgent'], order: 2 }),
      ];

      const result = selectTasksByTags(tasks, ['work', 'urgent']);
      expect(result).toHaveLength(1);
      expect(result[0]?.tags).toContain('work');
      expect(result[0]?.tags).toContain('urgent');
    });

    it('should return all non-archived tasks for empty tag filter', () => {
      const tasks = [
        createTestTask({ tags: ['work'], order: 0 }),
        createTestTask({ tags: [], order: 1 }),
        createTestTask({ status: 'archived', order: 2 }),
      ];

      const result = selectTasksByTags(tasks, []);
      expect(result).toHaveLength(2);
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ tags: ['work'], status: 'archived', order: 0 })];

      const result = selectTasksByTags(tasks, ['work']);
      expect(result).toHaveLength(0);
    });
  });

  // ==========================================================================
  // Grouped Selectors Tests
  // ==========================================================================
  describe('selectUpcomingTasksGrouped', () => {
    it('should group tasks by date', () => {
      const now = getToday();
      const twoDays = getRelativeDate(2);
      const threeDays = getRelativeDate(3);
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(twoDays),
          order: 0,
        }),
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(twoDays),
          order: 1,
        }),
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(threeDays),
          order: 2,
        }),
      ];

      const result = selectUpcomingTasksGrouped(tasks, null, now);
      const twoDaysKey = toDateString(twoDays);
      const threeDaysKey = toDateString(threeDays);

      expect(result[twoDaysKey]).toHaveLength(2);
      expect(result[threeDaysKey]).toHaveLength(1);
    });
  });

  describe('selectTasksGroupedByProject', () => {
    it('should group tasks by project', () => {
      const tasks = [
        createTestTask({ project: 'backend', order: 0 }),
        createTestTask({ project: 'frontend', order: 1 }),
        createTestTask({ project: 'backend', order: 2 }),
        createTestTask({ project: null, order: 3 }),
      ];

      const result = selectTasksGroupedByProject(tasks);
      expect(result['backend']).toHaveLength(2);
      expect(result['frontend']).toHaveLength(1);
      expect(result['(No Project)']).toHaveLength(1);
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ project: 'backend', status: 'archived', order: 0 })];

      const result = selectTasksGroupedByProject(tasks);
      expect(result['backend']).toBeUndefined();
    });
  });

  describe('selectTasksGroupedByTag', () => {
    it('should group tasks by tag (task appears in multiple groups)', () => {
      const tasks = [
        createTestTask({ tags: ['work', 'urgent'], order: 0 }),
        createTestTask({ tags: ['work'], order: 1 }),
        createTestTask({ tags: [], order: 2 }),
      ];

      const result = selectTasksGroupedByTag(tasks);
      expect(result['work']).toHaveLength(2);
      expect(result['urgent']).toHaveLength(1);
      expect(result['(No Tags)']).toHaveLength(1);
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ tags: ['work'], status: 'archived', order: 0 })];

      const result = selectTasksGroupedByTag(tasks);
      expect(result['work']).toBeUndefined();
    });
  });

  // ==========================================================================
  // Helper Selectors Tests
  // ==========================================================================
  describe('selectAllTagsFromTasks', () => {
    it('should return unique tags sorted alphabetically', () => {
      const tasks = [
        createTestTask({ tags: ['zebra', 'apple'], order: 0 }),
        createTestTask({ tags: ['apple', 'banana'], order: 1 }),
      ];

      const result = selectAllTagsFromTasks(tasks);
      expect(result).toEqual(['apple', 'banana', 'zebra']);
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ tags: ['secret'], status: 'archived', order: 0 })];

      const result = selectAllTagsFromTasks(tasks);
      expect(result).toHaveLength(0);
    });
  });

  describe('selectAllProjectsFromTasks', () => {
    it('should return unique projects sorted alphabetically', () => {
      const tasks = [
        createTestTask({ project: 'zebra', order: 0 }),
        createTestTask({ project: 'apple', order: 1 }),
        createTestTask({ project: 'apple', order: 2 }),
        createTestTask({ project: null, order: 3 }),
      ];

      const result = selectAllProjectsFromTasks(tasks);
      expect(result).toEqual(['apple', 'zebra']);
    });

    it('should exclude archived tasks', () => {
      const tasks = [createTestTask({ project: 'secret', status: 'archived', order: 0 })];

      const result = selectAllProjectsFromTasks(tasks);
      expect(result).toHaveLength(0);
    });
  });

  // ==========================================================================
  // selectFilteredTasks (Composite Selector) Tests
  // ==========================================================================
  describe('selectFilteredTasks', () => {
    const createViewState = (overrides: Partial<ViewState> = {}): ViewState => ({
      currentView: 'inbox',
      searchQuery: '',
      selectedTags: [],
      selectedProject: null,
      dateRange: null,
      ...overrides,
    });

    it('should filter by view', () => {
      const tasks = [
        createTestTask({ status: 'inbox', order: 0 }),
        createTestTask({ status: 'today', order: 1 }),
      ];

      const result = selectFilteredTasks(tasks, createViewState({ currentView: 'inbox' }));
      expect(result).toHaveLength(1);
      expect(result[0]?.status).toBe('inbox');
    });

    it('should combine view filter with search', () => {
      const tasks = [
        createTestTask({ title: 'Buy groceries', status: 'inbox', order: 0 }),
        createTestTask({ title: 'Call mom', status: 'inbox', order: 1 }),
      ];

      const result = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'inbox', searchQuery: 'groceries' })
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.title).toBe('Buy groceries');
    });

    it('should combine view filter with tag filter', () => {
      const tasks = [
        createTestTask({ tags: ['work'], status: 'inbox', order: 0 }),
        createTestTask({ tags: ['personal'], status: 'inbox', order: 1 }),
      ];

      const result = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'inbox', selectedTags: ['work'] })
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.tags).toContain('work');
    });

    it('should combine view filter with project filter', () => {
      const tasks = [
        createTestTask({ project: 'backend', status: 'inbox', order: 0 }),
        createTestTask({ project: 'frontend', status: 'inbox', order: 1 }),
      ];

      const result = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'inbox', selectedProject: 'backend' })
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.project).toBe('backend');
    });

    it('should use AND logic for all filters combined', () => {
      const tasks = [
        createTestTask({
          title: 'Backend task',
          project: 'backend',
          tags: ['work'],
          status: 'inbox',
          order: 0,
        }),
        createTestTask({
          title: 'Backend other',
          project: 'backend',
          tags: ['personal'],
          status: 'inbox',
          order: 1,
        }),
        createTestTask({
          title: 'Frontend task',
          project: 'frontend',
          tags: ['work'],
          status: 'inbox',
          order: 2,
        }),
      ];

      const result = selectFilteredTasks(
        tasks,
        createViewState({
          currentView: 'inbox',
          searchQuery: 'task',
          selectedProject: 'backend',
          selectedTags: ['work'],
        })
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.title).toBe('Backend task');
    });

    it('should handle today view with deduplication', () => {
      const today = new Date();
      const tasks = [
        createTestTask({
          status: 'today',
          dueDate: formatDate(today), // Both status 'today' AND due today
          order: 0,
        }),
      ];

      const result = selectFilteredTasks(tasks, createViewState({ currentView: 'today' }), today);
      expect(result).toHaveLength(1);
    });

    it('should use dateRange for upcoming view', () => {
      const fourteenDays = getRelativeDate(14);
      const tasks = [
        createTestTask({
          status: 'inbox',
          dueDate: formatDate(fourteenDays),
          order: 0,
        }),
      ];

      // Without custom range (default 7 days) - should not include 14 days out
      const defaultResult = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'upcoming' }),
        new Date()
      );
      expect(defaultResult).toHaveLength(0);

      // With custom 14-day range
      const customResult = selectFilteredTasks(
        tasks,
        createViewState({
          currentView: 'upcoming',
          dateRange: { start: new Date(), end: fourteenDays },
        }),
        new Date()
      );
      expect(customResult).toHaveLength(1);
    });

    it('should sort by order for most views', () => {
      const tasks = [
        createTestTask({ title: 'Third', status: 'inbox', order: 2 }),
        createTestTask({ title: 'First', status: 'inbox', order: 0 }),
        createTestTask({ title: 'Second', status: 'inbox', order: 1 }),
      ];

      const result = selectFilteredTasks(tasks, createViewState({ currentView: 'inbox' }));
      expect(result[0]?.title).toBe('First');
      expect(result[1]?.title).toBe('Second');
      expect(result[2]?.title).toBe('Third');
    });

    it('should sort completed view by completedAt descending', () => {
      const now = new Date();
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);

      const tasks = [
        createTestTask({
          title: 'Older',
          status: 'done',
          completedAt: yesterday.toISOString(),
          order: 0,
        }),
        createTestTask({
          title: 'Newer',
          status: 'done',
          completedAt: now.toISOString(),
          order: 1,
        }),
      ];

      const result = selectFilteredTasks(tasks, createViewState({ currentView: 'completed' }), now);
      expect(result[0]?.title).toBe('Newer');
      expect(result[1]?.title).toBe('Older');
    });

    it('search filter works across all views', () => {
      const tasks = [
        createTestTask({ title: 'Buy groceries', status: 'inbox', order: 0 }),
        createTestTask({ title: 'Buy milk', status: 'today', order: 1 }),
        createTestTask({ title: 'Buy eggs', status: 'someday', order: 2 }),
      ];

      // Search across inbox view
      const inboxResult = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'inbox', searchQuery: 'buy' })
      );
      expect(inboxResult).toHaveLength(1);
      expect(inboxResult[0]?.status).toBe('inbox');

      // Search across all view
      const allResult = selectFilteredTasks(
        tasks,
        createViewState({ currentView: 'all', searchQuery: 'buy' })
      );
      expect(allResult).toHaveLength(3);
    });
  });
});
