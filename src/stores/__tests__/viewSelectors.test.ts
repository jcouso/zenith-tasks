// src/stores/__tests__/viewSelectors.test.ts
// Tests for inbox and all tasks view selectors per Chunk 7.1 requirements

import { describe, it, expect } from 'vitest';
import { selectInboxTasks, selectAllTasks, selectViewCounts } from '../selectors';
import type { Task, TaskStatus } from '../types';

/**
 * Helper to create a test task with default values.
 */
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

describe('Inbox View Selectors (Chunk 7.1)', () => {
  describe('selectInboxTasks', () => {
    it('filters correctly - returns only tasks with status inbox from a mixed list', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', title: 'Inbox Task 1', order: 0 }),
        createTestTask({ id: '2', status: 'today', title: 'Today Task', order: 1 }),
        createTestTask({ id: '3', status: 'inbox', title: 'Inbox Task 2', order: 2 }),
        createTestTask({ id: '4', status: 'someday', title: 'Someday Task', order: 3 }),
        createTestTask({
          id: '5',
          status: 'done',
          title: 'Done Task',
          order: 4,
          completedAt: new Date().toISOString(),
        }),
        createTestTask({ id: '6', status: 'archived', title: 'Archived Task', order: 5 }),
        createTestTask({ id: '7', status: 'upcoming', title: 'Upcoming Task', order: 6 }),
        createTestTask({ id: '8', status: 'inbox', title: 'Inbox Task 3', order: 7 }),
      ];

      const result = selectInboxTasks(tasks);

      expect(result).toHaveLength(3);
      expect(result.every((task) => task.status === 'inbox')).toBe(true);
      expect(result.map((t) => t.title)).toEqual(['Inbox Task 1', 'Inbox Task 2', 'Inbox Task 3']);
    });

    it('empty result - returns empty array when no inbox tasks exist', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'today', title: 'Today Task', order: 0 }),
        createTestTask({ id: '2', status: 'someday', title: 'Someday Task', order: 1 }),
        createTestTask({
          id: '3',
          status: 'done',
          title: 'Done Task',
          order: 2,
          completedAt: new Date().toISOString(),
        }),
        createTestTask({ id: '4', status: 'archived', title: 'Archived Task', order: 3 }),
      ];

      const result = selectInboxTasks(tasks);

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('returns empty array when input is empty', () => {
      const result = selectInboxTasks([]);

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('sorts tasks by order field', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', title: 'Third', order: 2 }),
        createTestTask({ id: '2', status: 'inbox', title: 'First', order: 0 }),
        createTestTask({ id: '3', status: 'inbox', title: 'Second', order: 1 }),
      ];

      const result = selectInboxTasks(tasks);

      expect(result[0]?.title).toBe('First');
      expect(result[1]?.title).toBe('Second');
      expect(result[2]?.title).toBe('Third');
    });
  });

  describe('selectInboxCount (via selectViewCounts)', () => {
    it('returns correct number - count matches filtered array length', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', order: 0 }),
        createTestTask({ id: '2', status: 'today', order: 1 }),
        createTestTask({ id: '3', status: 'inbox', order: 2 }),
        createTestTask({ id: '4', status: 'inbox', order: 3 }),
        createTestTask({ id: '5', status: 'archived', order: 4 }),
      ];

      const counts = selectViewCounts(tasks);
      const inboxTasks = selectInboxTasks(tasks);

      expect(counts.inbox).toBe(3);
      expect(counts.inbox).toBe(inboxTasks.length);
    });

    it('returns zero when no inbox tasks exist', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'today', order: 0 }),
        createTestTask({
          id: '2',
          status: 'done',
          order: 1,
          completedAt: new Date().toISOString(),
        }),
      ];

      const counts = selectViewCounts(tasks);

      expect(counts.inbox).toBe(0);
    });

    it('returns zero for empty task list', () => {
      const counts = selectViewCounts([]);

      expect(counts.inbox).toBe(0);
    });
  });
});

describe('All Tasks View Selectors (Chunk 7.1)', () => {
  describe('selectAllTasks', () => {
    it('excludes archived - returns all tasks except those with status archived', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', title: 'Inbox Task', order: 0 }),
        createTestTask({ id: '2', status: 'today', title: 'Today Task', order: 1 }),
        createTestTask({ id: '3', status: 'archived', title: 'Archived Task 1', order: 2 }),
        createTestTask({ id: '4', status: 'someday', title: 'Someday Task', order: 3 }),
        createTestTask({ id: '5', status: 'archived', title: 'Archived Task 2', order: 4 }),
      ];

      const result = selectAllTasks(tasks);

      expect(result).toHaveLength(3);
      expect(result.some((t) => t.status === 'archived')).toBe(false);
    });

    it('includes all active statuses - includes inbox, today, upcoming, someday, done tasks', () => {
      const allActiveStatuses: TaskStatus[] = ['inbox', 'today', 'upcoming', 'someday', 'done'];
      const tasks: Task[] = allActiveStatuses.map((status, index) =>
        createTestTask({
          id: String(index + 1),
          status,
          title: `${status} Task`,
          order: index,
          // Add completedAt for done status
          ...(status === 'done' ? { completedAt: new Date().toISOString() } : {}),
        })
      );

      // Add an archived task to verify it's excluded
      tasks.push(createTestTask({ id: '6', status: 'archived', title: 'Archived', order: 5 }));

      const result = selectAllTasks(tasks);

      expect(result).toHaveLength(5);

      // Verify each active status is included
      for (const status of allActiveStatuses) {
        expect(result.some((t) => t.status === status)).toBe(true);
      }

      // Verify archived is excluded
      expect(result.some((t) => t.status === 'archived')).toBe(false);
    });

    it('returns empty array when all tasks are archived', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'archived', order: 0 }),
        createTestTask({ id: '2', status: 'archived', order: 1 }),
      ];

      const result = selectAllTasks(tasks);

      expect(result).toHaveLength(0);
    });

    it('returns empty array when input is empty', () => {
      const result = selectAllTasks([]);

      expect(result).toHaveLength(0);
    });

    it('sorts tasks by order field', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', title: 'Third', order: 2 }),
        createTestTask({ id: '2', status: 'today', title: 'First', order: 0 }),
        createTestTask({ id: '3', status: 'someday', title: 'Second', order: 1 }),
      ];

      const result = selectAllTasks(tasks);

      expect(result[0]?.title).toBe('First');
      expect(result[1]?.title).toBe('Second');
      expect(result[2]?.title).toBe('Third');
    });
  });

  describe('selectAllTasksCount (via selectViewCounts)', () => {
    it('returns correct number - count matches filtered array length', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'inbox', order: 0 }),
        createTestTask({ id: '2', status: 'today', order: 1 }),
        createTestTask({
          id: '3',
          status: 'done',
          order: 2,
          completedAt: new Date().toISOString(),
        }),
        createTestTask({ id: '4', status: 'archived', order: 3 }),
        createTestTask({ id: '5', status: 'someday', order: 4 }),
      ];

      const counts = selectViewCounts(tasks);
      const allTasks = selectAllTasks(tasks);

      expect(counts.all).toBe(4);
      expect(counts.all).toBe(allTasks.length);
    });

    it('returns zero when all tasks are archived', () => {
      const tasks: Task[] = [
        createTestTask({ id: '1', status: 'archived', order: 0 }),
        createTestTask({ id: '2', status: 'archived', order: 1 }),
      ];

      const counts = selectViewCounts(tasks);

      expect(counts.all).toBe(0);
    });

    it('returns zero for empty task list', () => {
      const counts = selectViewCounts([]);

      expect(counts.all).toBe(0);
    });

    it('correctly counts done tasks as part of all', () => {
      const tasks: Task[] = [
        createTestTask({
          id: '1',
          status: 'done',
          order: 0,
          completedAt: new Date().toISOString(),
        }),
        createTestTask({
          id: '2',
          status: 'done',
          order: 1,
          completedAt: new Date().toISOString(),
        }),
        createTestTask({ id: '3', status: 'inbox', order: 2 }),
      ];

      const counts = selectViewCounts(tasks);

      expect(counts.all).toBe(3);
    });
  });
});
