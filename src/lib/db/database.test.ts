// src/lib/db/database.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  db,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getAllTasks,
  getTasksByStatus,
  getTasksByProject,
  getTasksWithoutProject,
  getTasksByTag,
  getTasksDueBefore,
  getTasksDueOn,
  bulkCreateTasks,
  bulkUpdateTasks,
  bulkDeleteTasks,
  clearAllTasks,
  countTasks,
  countTasksByStatus,
} from './index';
import type { Task } from '@/types';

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

describe('TaskFlowDatabase', () => {
  beforeEach(async () => {
    await clearAllTasks();
  });

  afterEach(async () => {
    await clearAllTasks();
    vi.restoreAllMocks();
  });

  describe('Database Initialization', () => {
    it('should initialize with tasks table', () => {
      expect(db.tasks).toBeDefined();
      expect(db.name).toBe('taskflow');
    });

    it('should have correct version', () => {
      expect(db.verno).toBe(1);
    });
  });

  describe('createTask', () => {
    it('should create and return task id', async () => {
      const task = createTestTask();
      const id = await createTask(task);
      expect(id).toBe(task.id);
    });

    it('should persist task', async () => {
      const task = createTestTask();
      await createTask(task);
      expect(await getTask(task.id)).toEqual(task);
    });

    it('should reject duplicate ids', async () => {
      const task = createTestTask();
      await createTask(task);
      await expect(createTask(task)).rejects.toThrow();
    });
  });

  describe('getTask', () => {
    it('should return undefined for non-existent id', async () => {
      expect(await getTask('non-existent')).toBeUndefined();
    });
  });

  describe('updateTask', () => {
    it('should update fields and return 1', async () => {
      const task = createTestTask();
      await createTask(task);
      const result = await updateTask(task.id, { title: 'Updated' });
      expect(result).toBe(1);
      expect((await getTask(task.id))?.title).toBe('Updated');
    });

    it('should auto-update updatedAt', async () => {
      const task = createTestTask();
      await createTask(task);
      const mockNow = '2025-06-15T12:00:00.000Z';
      vi.spyOn(Date.prototype, 'toISOString').mockReturnValue(mockNow);

      await updateTask(task.id, { title: 'Updated' });
      expect((await getTask(task.id))?.updatedAt).toBe(mockNow);
    });

    it('should preserve timestamp when option set', async () => {
      const task = createTestTask();
      await createTask(task);
      await updateTask(task.id, { title: 'Updated' }, { preserveTimestamp: true });
      expect((await getTask(task.id))?.updatedAt).toBe(task.updatedAt);
    });

    it('should return 0 for non-existent task', async () => {
      expect(await updateTask('non-existent', { title: 'Test' })).toBe(0);
    });
  });

  describe('deleteTask', () => {
    it('should remove task', async () => {
      const task = createTestTask();
      await createTask(task);
      await deleteTask(task.id);
      expect(await getTask(task.id)).toBeUndefined();
    });

    it('should not throw for non-existent', async () => {
      await expect(deleteTask('non-existent')).resolves.not.toThrow();
    });
  });

  describe('getAllTasks', () => {
    it('should return all tasks', async () => {
      const t1 = createTestTask();
      const t2 = createTestTask();
      await createTask(t1);
      await createTask(t2);

      const tasks = await getAllTasks();
      expect(tasks).toHaveLength(2);
    });

    it('should return empty array when no tasks', async () => {
      const tasks = await getAllTasks();
      expect(tasks).toEqual([]);
    });
  });

  describe('getTasksByStatus', () => {
    it('should filter and sort by order', async () => {
      await createTask(createTestTask({ status: 'inbox', order: 2 }));
      await createTask(createTestTask({ status: 'today', order: 0 }));
      await createTask(createTestTask({ status: 'inbox', order: 0 }));

      const tasks = await getTasksByStatus('inbox');
      expect(tasks).toHaveLength(2);
      expect(tasks[0]!.order).toBe(0);
      expect(tasks[1]!.order).toBe(2);
    });
  });

  describe('getTasksByProject', () => {
    it('should filter by project', async () => {
      await createTask(createTestTask({ project: 'Work' }));
      await createTask(createTestTask({ project: null }));

      const tasks = await getTasksByProject('Work');
      expect(tasks).toHaveLength(1);
      expect(tasks[0]!.project).toBe('Work');
    });
  });

  describe('getTasksWithoutProject', () => {
    it('should return tasks with null project', async () => {
      await createTask(createTestTask({ project: 'Work' }));
      await createTask(createTestTask({ project: null }));
      await createTask(createTestTask({ project: null }));

      const tasks = await getTasksWithoutProject();
      expect(tasks).toHaveLength(2);
      expect(tasks.every((t) => t.project === null)).toBe(true);
    });
  });

  describe('getTasksByTag', () => {
    it('should filter by tag', async () => {
      await createTask(createTestTask({ tags: ['urgent', 'work'] }));
      await createTask(createTestTask({ tags: ['personal'] }));

      const tasks = await getTasksByTag('urgent');
      expect(tasks).toHaveLength(1);
    });
  });

  describe('getTasksDueBefore', () => {
    it('should return tasks before date', async () => {
      await createTask(createTestTask({ dueDate: '2024-01-01' }));
      await createTask(createTestTask({ dueDate: '2024-02-01' }));

      const tasks = await getTasksDueBefore('2024-01-15');
      expect(tasks).toHaveLength(1);
    });

    it('should exclude tasks with null dueDate', async () => {
      await createTask(createTestTask({ dueDate: '2024-01-01' }));
      await createTask(createTestTask({ dueDate: null }));

      const tasks = await getTasksDueBefore('2024-12-31');
      expect(tasks).toHaveLength(1);
      expect(tasks[0]!.dueDate).toBe('2024-01-01');
    });
  });

  describe('getTasksDueOn', () => {
    it('should return tasks with exact date', async () => {
      await createTask(createTestTask({ dueDate: '2024-01-15' }));
      await createTask(createTestTask({ dueDate: '2024-01-16' }));

      expect(await getTasksDueOn('2024-01-15')).toHaveLength(1);
    });

    it('should exclude tasks with null dueDate', async () => {
      await createTask(createTestTask({ dueDate: '2024-01-15' }));
      await createTask(createTestTask({ dueDate: null }));

      const tasks = await getTasksDueOn('2024-01-15');
      expect(tasks).toHaveLength(1);
    });
  });

  describe('bulkCreateTasks', () => {
    it('should create multiple tasks', async () => {
      const tasks = [createTestTask(), createTestTask(), createTestTask()];
      const ids = await bulkCreateTasks(tasks);
      expect(ids).toHaveLength(3);
      expect(await countTasks()).toBe(3);
    });
  });

  describe('bulkUpdateTasks', () => {
    it('should update multiple and return success count', async () => {
      const t1 = createTestTask();
      const t2 = createTestTask();
      await createTask(t1);
      await createTask(t2);

      const count = await bulkUpdateTasks([
        { id: t1.id, changes: { status: 'done' } },
        { id: t2.id, changes: { status: 'done' } },
        { id: 'non-existent', changes: { status: 'done' } },
      ]);

      expect(count).toBe(2); // Only 2 existed
    });
  });

  describe('bulkDeleteTasks', () => {
    it('should delete multiple tasks', async () => {
      const t1 = createTestTask();
      const t2 = createTestTask();
      await createTask(t1);
      await createTask(t2);

      await bulkDeleteTasks([t1.id, t2.id]);
      expect(await countTasks()).toBe(0);
    });
  });

  describe('countTasks', () => {
    it('should return total count', async () => {
      await createTask(createTestTask());
      await createTask(createTestTask());
      expect(await countTasks()).toBe(2);
    });

    it('should return 0 when empty', async () => {
      expect(await countTasks()).toBe(0);
    });
  });

  describe('countTasksByStatus', () => {
    it('should count by status', async () => {
      await createTask(createTestTask({ status: 'inbox' }));
      await createTask(createTestTask({ status: 'inbox' }));
      await createTask(createTestTask({ status: 'today' }));

      expect(await countTasksByStatus('inbox')).toBe(2);
    });
  });
});
