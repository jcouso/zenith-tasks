// src/stores/taskStore.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from '@testing-library/react';
import { useTaskStore, selectTaskById, selectAllTasks, selectTasksByStatus } from './taskStore';
import { db } from '@/lib/db';
import type { Task } from './types';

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

// Reset store state to initial values
function resetStore() {
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: true,
    isHydrated: false,
    hydrateError: null,
  });
}

describe('taskStore', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    resetStore();
  });

  afterEach(async () => {
    await db.tasks.clear();
    vi.restoreAllMocks();
  });

  // ==========================================================================
  // Hydration Tests
  // ==========================================================================
  describe('hydrate', () => {
    it('should load tasks from IndexedDB', async () => {
      // Setup: Add tasks directly to IndexedDB
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert
      const state = useTaskStore.getState();
      expect(Object.keys(state.tasks)).toHaveLength(2);
      expect(state.tasks[task1.id]).toEqual(task1);
      expect(state.tasks[task2.id]).toEqual(task2);
    });

    it('should set isHydrated flag after hydration completes', async () => {
      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.isHydrated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('should handle empty database', async () => {
      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.tasks).toEqual({});
      expect(state.taskIds).toEqual([]);
      expect(state.isHydrated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('should preserve task order based on order field', async () => {
      // Setup: Add tasks with specific order values (not in insertion order)
      const task1 = createTestTask({ title: 'Third', order: 2 });
      const task2 = createTestTask({ title: 'First', order: 0 });
      const task3 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.taskIds).toHaveLength(3);
      // taskIds should be sorted by order field
      expect(state.tasks[state.taskIds[0]!]?.title).toBe('First');
      expect(state.tasks[state.taskIds[1]!]?.title).toBe('Second');
      expect(state.tasks[state.taskIds[2]!]?.title).toBe('Third');
    });

    it('should set hydrateError on database failure', async () => {
      // Setup: Mock database to throw
      const mockError = new Error('Database error');
      vi.spyOn(db.tasks, 'orderBy').mockImplementation(() => {
        throw mockError;
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.hydrateError).toBe(mockError);
      expect(state.isHydrated).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('should set isLoading true during hydration', async () => {
      // Setup: Track state changes during hydration
      let loadingDuringHydrate = false;

      const originalHydrate = useTaskStore.getState().hydrate;
      vi.spyOn(db.tasks, 'orderBy').mockImplementation(() => {
        loadingDuringHydrate = useTaskStore.getState().isLoading;
        return {
          toArray: () => Promise.resolve([]),
        } as unknown as ReturnType<typeof db.tasks.orderBy>;
      });

      // Act
      await act(async () => {
        await originalHydrate();
      });

      // Assert
      expect(loadingDuringHydrate).toBe(true);
    });
  });

  // ==========================================================================
  // createTask Tests
  // ==========================================================================
  describe('createTask', () => {
    it('should add task to store with correct order', async () => {
      // Hydrate first
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let task: Task;
      await act(async () => {
        task = await useTaskStore.getState().createTask({ title: 'New Task' });
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.tasks[task!.id]).toBeDefined();
      expect(state.taskIds).toContain(task!.id);
      expect(task!.order).toBe(0); // First task
    });

    it('should generate UUID and set timestamps', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const before = new Date().toISOString();

      let task: Task;
      await act(async () => {
        task = await useTaskStore.getState().createTask({ title: 'New Task' });
      });

      const after = new Date().toISOString();

      // Assert
      expect(task!.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      );
      expect(task!.createdAt >= before && task!.createdAt <= after).toBe(true);
      expect(task!.updatedAt).toBe(task!.createdAt);
    });

    it('should apply defaults correctly', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      let task: Task;
      await act(async () => {
        task = await useTaskStore.getState().createTask({ title: 'New Task' });
      });

      // Assert defaults
      expect(task!.status).toBe('inbox');
      expect(task!.priority).toBe('p4');
      expect(task!.description).toBeNull();
      expect(task!.dueDate).toBeNull();
      expect(task!.dueTime).toBeNull();
      expect(task!.tags).toEqual([]);
      expect(task!.project).toBeNull();
      expect(task!.recurrence).toBeNull();
      expect(task!.subtasks).toEqual([]);
      expect(task!.notes).toEqual([]);
      expect(task!.completedAt).toBeNull();
    });

    it('should persist task to IndexedDB', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      let task: Task;
      await act(async () => {
        task = await useTaskStore.getState().createTask({ title: 'New Task' });
      });

      // Assert: Task exists in IndexedDB
      const dbTask = await db.tasks.get(task!.id);
      expect(dbTask).toEqual(task!);
    });

    it('should handle concurrent calls correctly with unique order values', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Create multiple tasks concurrently
      const results = await act(async () => {
        return Promise.all([
          useTaskStore.getState().createTask({ title: 'Task 1' }),
          useTaskStore.getState().createTask({ title: 'Task 2' }),
          useTaskStore.getState().createTask({ title: 'Task 3' }),
        ]);
      });

      // Assert: All have unique order values
      const orders = results.map((t) => t.order);
      const uniqueOrders = new Set(orders);
      expect(uniqueOrders.size).toBe(3);

      // Assert: Store has all 3 tasks
      const state = useTaskStore.getState();
      expect(state.taskIds).toHaveLength(3);
    });

    it('should rollback on IndexedDB failure', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.add to fail
      const mockError = new Error('IndexedDB write failed');
      vi.spyOn(db.tasks, 'add').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().createTask({ title: 'New Task' });
        })
      ).rejects.toThrow('IndexedDB write failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.taskIds).toHaveLength(0);
      expect(Object.keys(state.tasks)).toHaveLength(0);
    });

    it('should accept optional fields', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      let task: Task;
      await act(async () => {
        task = await useTaskStore.getState().createTask({
          title: 'Custom Task',
          description: 'A description',
          status: 'today',
          priority: 'p1',
          dueDate: '2025-01-15',
          dueTime: '14:00',
          tags: ['urgent', 'work'],
          project: 'Project A',
        });
      });

      // Assert
      expect(task!.description).toBe('A description');
      expect(task!.status).toBe('today');
      expect(task!.priority).toBe('p1');
      expect(task!.dueDate).toBe('2025-01-15');
      expect(task!.dueTime).toBe('14:00');
      expect(task!.tags).toEqual(['urgent', 'work']);
      expect(task!.project).toBe('Project A');
    });
  });

  // ==========================================================================
  // updateTask Tests
  // ==========================================================================
  describe('updateTask', () => {
    it('should modify task and update timestamp', async () => {
      // Setup
      const task = createTestTask({ title: 'Original' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const originalUpdatedAt = task.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Act
      let updatedTask: Task;
      await act(async () => {
        updatedTask = await useTaskStore.getState().updateTask(task.id, { title: 'Updated' });
      });

      // Assert
      expect(updatedTask!.title).toBe('Updated');
      expect(updatedTask!.updatedAt).not.toBe(originalUpdatedAt);
    });

    it('should preserve unchanged fields', async () => {
      const task = createTestTask({
        title: 'Original',
        description: 'Keep me',
        priority: 'p1',
        tags: ['tag1'],
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Only update title
      let updatedTask: Task;
      await act(async () => {
        updatedTask = await useTaskStore.getState().updateTask(task.id, { title: 'New Title' });
      });

      // Assert: Other fields preserved
      expect(updatedTask!.description).toBe('Keep me');
      expect(updatedTask!.priority).toBe('p1');
      expect(updatedTask!.tags).toEqual(['tag1']);
    });

    it('should persist to IndexedDB', async () => {
      const task = createTestTask({ title: 'Original' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().updateTask(task.id, { title: 'Updated' });
      });

      // Assert: Check IndexedDB
      const dbTask = await db.tasks.get(task.id);
      expect(dbTask?.title).toBe('Updated');
    });

    it('should throw for non-existent task', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().updateTask('non-existent', { title: 'Updated' });
        })
      ).rejects.toThrow('Task not found: non-existent');
    });

    it('should not allow modifying id via updates', async () => {
      const task = createTestTask();
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: TypeScript should prevent this, but verify runtime behavior
      let updatedTask: Task;
      await act(async () => {
        // @ts-expect-error - Testing runtime behavior
        updatedTask = await useTaskStore.getState().updateTask(task.id, { id: 'new-id' });
      });

      // Assert: id should be unchanged (original task id is used for lookup)
      expect(updatedTask!.id).toBe(task.id);
    });

    it('should rollback on IndexedDB failure', async () => {
      const task = createTestTask({ title: 'Original' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.put to fail
      const mockError = new Error('IndexedDB write failed');
      vi.spyOn(db.tasks, 'put').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().updateTask(task.id, { title: 'Updated' });
        })
      ).rejects.toThrow('IndexedDB write failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]?.title).toBe('Original');
    });
  });

  // ==========================================================================
  // deleteTask Tests
  // ==========================================================================
  describe('deleteTask', () => {
    it('should remove task from store and IndexedDB', async () => {
      const task = createTestTask();
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().deleteTask(task.id);
      });

      // Assert: Removed from store
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]).toBeUndefined();
      expect(state.taskIds).not.toContain(task.id);

      // Assert: Removed from IndexedDB
      const dbTask = await db.tasks.get(task.id);
      expect(dbTask).toBeUndefined();
    });

    it('should throw for non-existent task', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().deleteTask('non-existent');
        })
      ).rejects.toThrow('Task not found: non-existent');
    });

    it('should rollback on IndexedDB failure', async () => {
      const task = createTestTask();
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.delete to fail
      const mockError = new Error('IndexedDB delete failed');
      vi.spyOn(db.tasks, 'delete').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().deleteTask(task.id);
        })
      ).rejects.toThrow('IndexedDB delete failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]).toBeDefined();
      expect(state.taskIds).toContain(task.id);
    });
  });

  // ==========================================================================
  // completeTask Tests
  // ==========================================================================
  describe('completeTask', () => {
    it('should set status to done and completedAt', async () => {
      const task = createTestTask({ status: 'inbox' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const before = new Date().toISOString();

      // Act
      let completedTask: Task;
      await act(async () => {
        completedTask = await useTaskStore.getState().completeTask(task.id);
      });

      const after = new Date().toISOString();

      // Assert
      expect(completedTask!.status).toBe('done');
      expect(completedTask!.completedAt).not.toBeNull();
      expect(completedTask!.completedAt! >= before && completedTask!.completedAt! <= after).toBe(
        true
      );
    });

    it('should be idempotent (no-op if already done)', async () => {
      const now = new Date().toISOString();
      const task = createTestTask({
        status: 'done',
        completedAt: now,
        updatedAt: now,
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task;
      await act(async () => {
        result = await useTaskStore.getState().completeTask(task.id);
      });

      // Assert: Returns same task, no changes
      expect(result!.completedAt).toBe(now);
      expect(result!.updatedAt).toBe(now);
    });

    it('should persist to IndexedDB', async () => {
      const task = createTestTask({ status: 'inbox' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().completeTask(task.id);
      });

      // Assert: Check IndexedDB
      const dbTask = await db.tasks.get(task.id);
      expect(dbTask?.status).toBe('done');
      expect(dbTask?.completedAt).not.toBeNull();
    });

    it('should throw for non-existent task', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      await expect(
        act(async () => {
          await useTaskStore.getState().completeTask('non-existent');
        })
      ).rejects.toThrow('Task not found: non-existent');
    });

    it('should rollback on failure', async () => {
      const task = createTestTask({ status: 'inbox' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.put to fail
      vi.spyOn(db.tasks, 'put').mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().completeTask(task.id);
        })
      ).rejects.toThrow('DB error');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]?.status).toBe('inbox');
      expect(state.tasks[task.id]?.completedAt).toBeNull();
    });
  });

  // ==========================================================================
  // uncompleteTask Tests
  // ==========================================================================
  describe('uncompleteTask', () => {
    it('should revert to inbox by default', async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task;
      await act(async () => {
        result = await useTaskStore.getState().uncompleteTask(task.id);
      });

      // Assert
      expect(result!.status).toBe('inbox');
      expect(result!.completedAt).toBeNull();
    });

    it('should accept custom target status', async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task;
      await act(async () => {
        result = await useTaskStore.getState().uncompleteTask(task.id, 'today');
      });

      // Assert
      expect(result!.status).toBe('today');
    });

    it('should clear completedAt', async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task;
      await act(async () => {
        result = await useTaskStore.getState().uncompleteTask(task.id);
      });

      // Assert
      expect(result!.completedAt).toBeNull();
    });

    it('should be idempotent (no-op if not done)', async () => {
      const task = createTestTask({ status: 'today' });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task;
      await act(async () => {
        result = await useTaskStore.getState().uncompleteTask(task.id);
      });

      // Assert: Returns same task, status unchanged
      expect(result!.status).toBe('today');
    });

    it('should persist to IndexedDB', async () => {
      const task = createTestTask({
        status: 'done',
        completedAt: new Date().toISOString(),
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().uncompleteTask(task.id, 'someday');
      });

      // Assert
      const dbTask = await db.tasks.get(task.id);
      expect(dbTask?.status).toBe('someday');
      expect(dbTask?.completedAt).toBeNull();
    });

    it('should throw for non-existent task', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      await expect(
        act(async () => {
          await useTaskStore.getState().uncompleteTask('non-existent');
        })
      ).rejects.toThrow('Task not found: non-existent');
    });

    it('should rollback on failure', async () => {
      const completedAt = new Date().toISOString();
      const task = createTestTask({
        status: 'done',
        completedAt,
      });
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.put to fail
      vi.spyOn(db.tasks, 'put').mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().uncompleteTask(task.id);
        })
      ).rejects.toThrow('DB error');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]?.status).toBe('done');
      expect(state.tasks[task.id]?.completedAt).toBe(completedAt);
    });
  });

  // ==========================================================================
  // getTask Tests
  // ==========================================================================
  describe('getTask', () => {
    it('should return task if exists', async () => {
      const task = createTestTask();
      await db.tasks.add(task);
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      const result = useTaskStore.getState().getTask(task.id);

      // Assert
      expect(result).toEqual(task);
    });

    it('should return undefined if not exists', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      const result = useTaskStore.getState().getTask('non-existent');

      // Assert
      expect(result).toBeUndefined();
    });
  });

  // ==========================================================================
  // Selector Tests
  // ==========================================================================
  describe('selectors', () => {
    describe('selectTaskById', () => {
      it('should return correct task', async () => {
        const task = createTestTask();
        await db.tasks.add(task);
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();
        const result = selectTaskById(task.id)(state);
        expect(result).toEqual(task);
      });

      it('should return undefined for non-existent', async () => {
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();
        const result = selectTaskById('non-existent')(state);
        expect(result).toBeUndefined();
      });
    });

    describe('selectAllTasks', () => {
      it('should return all tasks in order', async () => {
        const task1 = createTestTask({ title: 'First', order: 0 });
        const task2 = createTestTask({ title: 'Second', order: 1 });
        await db.tasks.bulkAdd([task1, task2]);
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();
        const result = selectAllTasks(state);

        expect(result).toHaveLength(2);
        expect(result[0]?.title).toBe('First');
        expect(result[1]?.title).toBe('Second');
      });

      it('should filter out undefined values', async () => {
        // Setup: Manually corrupt state with undefined
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        useTaskStore.setState({
          tasks: {},
          taskIds: ['non-existent-id'],
        });

        const state = useTaskStore.getState();
        const result = selectAllTasks(state);

        expect(result).toEqual([]);
      });

      it('should return empty array when no tasks', async () => {
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();
        const result = selectAllTasks(state);

        expect(result).toEqual([]);
      });
    });

    describe('selectTasksByStatus', () => {
      it('should filter by status correctly', async () => {
        const inbox1 = createTestTask({ status: 'inbox', order: 0 });
        const inbox2 = createTestTask({ status: 'inbox', order: 1 });
        const today = createTestTask({ status: 'today', order: 2 });
        await db.tasks.bulkAdd([inbox1, inbox2, today]);
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();

        const inboxTasks = selectTasksByStatus('inbox')(state);
        expect(inboxTasks).toHaveLength(2);

        const todayTasks = selectTasksByStatus('today')(state);
        expect(todayTasks).toHaveLength(1);

        const doneTasks = selectTasksByStatus('done')(state);
        expect(doneTasks).toHaveLength(0);
      });

      it('should maintain order within filtered results', async () => {
        const task1 = createTestTask({
          status: 'inbox',
          title: 'Second',
          order: 1,
        });
        const task2 = createTestTask({
          status: 'inbox',
          title: 'First',
          order: 0,
        });
        const task3 = createTestTask({
          status: 'today',
          title: 'Other',
          order: 2,
        });
        await db.tasks.bulkAdd([task1, task2, task3]);
        await act(async () => {
          await useTaskStore.getState().hydrate();
        });

        const state = useTaskStore.getState();
        const result = selectTasksByStatus('inbox')(state);

        expect(result[0]?.title).toBe('First');
        expect(result[1]?.title).toBe('Second');
      });
    });
  });
});
