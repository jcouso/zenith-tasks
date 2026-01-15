// src/stores/taskStore.bulk.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from '@testing-library/react';
import { useTaskStore } from './taskStore';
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

describe('taskStore bulk operations', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    resetStore();
  });

  afterEach(async () => {
    await db.tasks.clear();
    vi.restoreAllMocks();
  });

  // ==========================================================================
  // bulkDelete Tests
  // ==========================================================================
  describe('bulkDelete', () => {
    it('should remove multiple tasks from store', async () => {
      // Setup: Add tasks directly to IndexedDB
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      const task3 = createTestTask({ title: 'Task 3', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().bulkDelete([task1.id, task3.id]);
      });

      // Assert: Both tasks and taskIds are updated
      const state = useTaskStore.getState();
      expect(Object.keys(state.tasks)).toHaveLength(1);
      expect(state.tasks[task2.id]).toBeDefined();
      expect(state.tasks[task1.id]).toBeUndefined();
      expect(state.tasks[task3.id]).toBeUndefined();
      expect(state.taskIds).toEqual([task2.id]);
    });

    it('should do nothing with empty array', async () => {
      const task = createTestTask({ order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const bulkDeleteSpy = vi.spyOn(db.tasks, 'bulkDelete');

      // Act
      await act(async () => {
        await useTaskStore.getState().bulkDelete([]);
      });

      // Assert: No state changes or DB calls
      const state = useTaskStore.getState();
      expect(state.taskIds).toHaveLength(1);
      expect(bulkDeleteSpy).not.toHaveBeenCalled();
    });

    it('should skip non-existent IDs gracefully', async () => {
      const task = createTestTask({ order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Try to delete non-existent IDs (should not throw)
      await act(async () => {
        await useTaskStore.getState().bulkDelete(['non-existent-1', 'non-existent-2']);
      });

      // Assert: Original task still present
      const state = useTaskStore.getState();
      expect(state.tasks[task.id]).toBeDefined();
      expect(state.taskIds).toHaveLength(1);
    });

    it('should delete only valid IDs when given mix of valid and invalid IDs', async () => {
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Mix of valid and invalid IDs
      await act(async () => {
        await useTaskStore.getState().bulkDelete([task1.id, 'non-existent', task2.id]);
      });

      // Assert: Only valid tasks deleted
      const state = useTaskStore.getState();
      expect(Object.keys(state.tasks)).toHaveLength(0);
      expect(state.taskIds).toHaveLength(0);
    });

    it('should persist to IndexedDB', async () => {
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().bulkDelete([task1.id]);
      });

      // Assert: Task removed from IndexedDB
      const dbTask1 = await db.tasks.get(task1.id);
      const dbTask2 = await db.tasks.get(task2.id);
      expect(dbTask1).toBeUndefined();
      expect(dbTask2).toBeDefined();
    });

    it('should rollback on IndexedDB failure', async () => {
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.bulkDelete to fail
      const mockError = new Error('IndexedDB delete failed');
      vi.spyOn(db.tasks, 'bulkDelete').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().bulkDelete([task1.id, task2.id]);
        })
      ).rejects.toThrow('IndexedDB delete failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(Object.keys(state.tasks)).toHaveLength(2);
      expect(state.taskIds).toHaveLength(2);
    });
  });

  // ==========================================================================
  // bulkUpdate Tests
  // ==========================================================================
  describe('bulkUpdate', () => {
    it('should apply same updates to multiple tasks', async () => {
      const task1 = createTestTask({ title: 'Task 1', priority: 'p3', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', priority: 'p3', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore.getState().bulkUpdate([task1.id, task2.id], { priority: 'p1' });
      });

      // Assert
      expect(result!).toHaveLength(2);
      expect(result![0]!.priority).toBe('p1');
      expect(result![1]!.priority).toBe('p1');

      const state = useTaskStore.getState();
      expect(state.tasks[task1.id]?.priority).toBe('p1');
      expect(state.tasks[task2.id]?.priority).toBe('p1');
    });

    it('should return empty array with empty ID array', async () => {
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore.getState().bulkUpdate([], { priority: 'p1' });
      });

      // Assert
      expect(result!).toEqual([]);
    });

    it('should skip non-existent IDs', async () => {
      const task = createTestTask({ priority: 'p3', order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore
          .getState()
          .bulkUpdate([task.id, 'non-existent'], { priority: 'p1' });
      });

      // Assert: Only existing task updated
      expect(result!).toHaveLength(1);
      expect(result![0]!.id).toBe(task.id);
    });

    it('should update updatedAt timestamp on all affected tasks', async () => {
      const oldTime = '2024-01-01T00:00:00.000Z';
      const task1 = createTestTask({ title: 'Task 1', updatedAt: oldTime, order: 0 });
      const task2 = createTestTask({ title: 'Task 2', updatedAt: oldTime, order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const before = new Date().toISOString();

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore.getState().bulkUpdate([task1.id, task2.id], { priority: 'p1' });
      });

      const after = new Date().toISOString();

      // Assert
      expect(result![0]!.updatedAt >= before && result![0]!.updatedAt <= after).toBe(true);
      expect(result![1]!.updatedAt >= before && result![1]!.updatedAt <= after).toBe(true);
      expect(result![0]!.updatedAt).not.toBe(oldTime);
    });

    it('should set completedAt when changing status to done', async () => {
      const task1 = createTestTask({ title: 'Task 1', status: 'inbox', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', status: 'today', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const before = new Date().toISOString();

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore.getState().bulkUpdate([task1.id, task2.id], { status: 'done' });
      });

      const after = new Date().toISOString();

      // Assert
      expect(result![0]!.status).toBe('done');
      expect(result![0]!.completedAt).not.toBeNull();
      expect(result![0]!.completedAt! >= before && result![0]!.completedAt! <= after).toBe(true);
      expect(result![1]!.status).toBe('done');
      expect(result![1]!.completedAt).not.toBeNull();
    });

    it('should clear completedAt when changing from done', async () => {
      const now = new Date().toISOString();
      const task1 = createTestTask({
        title: 'Task 1',
        status: 'done',
        completedAt: now,
        order: 0,
      });
      const task2 = createTestTask({
        title: 'Task 2',
        status: 'done',
        completedAt: now,
        order: 1,
      });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore
          .getState()
          .bulkUpdate([task1.id, task2.id], { status: 'inbox' });
      });

      // Assert
      expect(result![0]!.status).toBe('inbox');
      expect(result![0]!.completedAt).toBeNull();
      expect(result![1]!.status).toBe('inbox');
      expect(result![1]!.completedAt).toBeNull();
    });

    it('should persist to IndexedDB', async () => {
      const task1 = createTestTask({ title: 'Task 1', priority: 'p3', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', priority: 'p3', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().bulkUpdate([task1.id, task2.id], { priority: 'p1' });
      });

      // Assert: Check IndexedDB
      const dbTask1 = await db.tasks.get(task1.id);
      const dbTask2 = await db.tasks.get(task2.id);
      expect(dbTask1?.priority).toBe('p1');
      expect(dbTask2?.priority).toBe('p1');
    });

    it('should rollback on IndexedDB failure', async () => {
      const task1 = createTestTask({ title: 'Task 1', priority: 'p3', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', priority: 'p3', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.bulkPut to fail
      const mockError = new Error('IndexedDB write failed');
      vi.spyOn(db.tasks, 'bulkPut').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().bulkUpdate([task1.id, task2.id], { priority: 'p1' });
        })
      ).rejects.toThrow('IndexedDB write failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.tasks[task1.id]?.priority).toBe('p3');
      expect(state.tasks[task2.id]?.priority).toBe('p3');
    });

    it('should return array of updated tasks', async () => {
      const task1 = createTestTask({ title: 'Task 1', order: 0 });
      const task2 = createTestTask({ title: 'Task 2', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      let result: Task[];
      await act(async () => {
        result = await useTaskStore
          .getState()
          .bulkUpdate([task1.id, task2.id], { description: 'Updated' });
      });

      // Assert
      expect(result!).toHaveLength(2);
      expect(result![0]!.id).toBe(task1.id);
      expect(result![0]!.description).toBe('Updated');
      expect(result![1]!.id).toBe(task2.id);
      expect(result![1]!.description).toBe('Updated');
    });
  });

  // ==========================================================================
  // moveTask Tests
  // ==========================================================================
  describe('moveTask', () => {
    it('should move task to beginning (index 0)', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task3 to beginning
      await act(async () => {
        await useTaskStore.getState().moveTask(task3.id, 0);
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task3.id, task1.id, task2.id]);
      expect(state.tasks[task3.id]?.order).toBe(0);
      expect(state.tasks[task1.id]?.order).toBe(1);
      expect(state.tasks[task2.id]?.order).toBe(2);
    });

    it('should move task to end', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task1 to end
      await act(async () => {
        await useTaskStore.getState().moveTask(task1.id, 2);
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task2.id, task3.id, task1.id]);
      expect(state.tasks[task2.id]?.order).toBe(0);
      expect(state.tasks[task3.id]?.order).toBe(1);
      expect(state.tasks[task1.id]?.order).toBe(2);
    });

    it('should move task to middle position', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      const task4 = createTestTask({ title: 'Fourth', order: 3 });
      await db.tasks.bulkAdd([task1, task2, task3, task4]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task4 to position 1
      await act(async () => {
        await useTaskStore.getState().moveTask(task4.id, 1);
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task1.id, task4.id, task2.id, task3.id]);
    });

    it('should do nothing when moving to same position', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const bulkPutSpy = vi.spyOn(db.tasks, 'bulkPut');

      // Act: Move task1 to position 0 (same position)
      await act(async () => {
        await useTaskStore.getState().moveTask(task1.id, 0);
      });

      // Assert: No DB call
      expect(bulkPutSpy).not.toHaveBeenCalled();

      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task1.id, task2.id]);
    });

    it('should do nothing with non-existent ID', async () => {
      const task = createTestTask({ order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const bulkPutSpy = vi.spyOn(db.tasks, 'bulkPut');

      // Act
      await act(async () => {
        await useTaskStore.getState().moveTask('non-existent', 0);
      });

      // Assert: No changes
      expect(bulkPutSpy).not.toHaveBeenCalled();
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task.id]);
    });

    it('should clamp negative index to 0', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task2 to negative index
      await act(async () => {
        await useTaskStore.getState().moveTask(task2.id, -5);
      });

      // Assert: task2 moved to beginning
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task2.id, task1.id]);
    });

    it('should clamp index beyond list length', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task1 to index beyond list length
      await act(async () => {
        await useTaskStore.getState().moveTask(task1.id, 100);
      });

      // Assert: task1 moved to end (index 1)
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task2.id, task1.id]);
    });

    it('should update order field for affected tasks', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task3 to beginning
      await act(async () => {
        await useTaskStore.getState().moveTask(task3.id, 0);
      });

      // Assert: All tasks have correct order values
      const state = useTaskStore.getState();
      expect(state.tasks[task3.id]?.order).toBe(0);
      expect(state.tasks[task1.id]?.order).toBe(1);
      expect(state.tasks[task2.id]?.order).toBe(2);
    });

    it('should persist order changes to IndexedDB', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Move task2 to beginning
      await act(async () => {
        await useTaskStore.getState().moveTask(task2.id, 0);
      });

      // Assert: Check IndexedDB
      const dbTask1 = await db.tasks.get(task1.id);
      const dbTask2 = await db.tasks.get(task2.id);
      expect(dbTask2?.order).toBe(0);
      expect(dbTask1?.order).toBe(1);
    });

    it('should rollback on IndexedDB failure', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.bulkPut to fail
      const mockError = new Error('IndexedDB write failed');
      vi.spyOn(db.tasks, 'bulkPut').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().moveTask(task2.id, 0);
        })
      ).rejects.toThrow('IndexedDB write failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task1.id, task2.id]);
      expect(state.tasks[task1.id]?.order).toBe(0);
      expect(state.tasks[task2.id]?.order).toBe(1);
    });
  });

  // ==========================================================================
  // reorderTasks Tests
  // ==========================================================================
  describe('reorderTasks', () => {
    it('should reorder according to provided array', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Reorder to reverse
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task3.id, task2.id, task1.id]);
      });

      // Assert
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task3.id, task2.id, task1.id]);
      expect(state.tasks[task3.id]?.order).toBe(0);
      expect(state.tasks[task2.id]?.order).toBe(1);
      expect(state.tasks[task1.id]?.order).toBe(2);
    });

    it('should preserve relative order of missing IDs', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      const task4 = createTestTask({ title: 'Fourth', order: 3 });
      await db.tasks.bulkAdd([task1, task2, task3, task4]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Only reorder task3 and task1, task2 and task4 should follow
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task3.id, task1.id]);
      });

      // Assert: Missing IDs (task2, task4) maintain relative order after provided IDs
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task3.id, task1.id, task2.id, task4.id]);
    });

    it('should do nothing with empty array', async () => {
      const task = createTestTask({ order: 0 });
      await db.tasks.add(task);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const bulkPutSpy = vi.spyOn(db.tasks, 'bulkPut');

      // Act
      await act(async () => {
        await useTaskStore.getState().reorderTasks([]);
      });

      // Assert: No changes
      expect(bulkPutSpy).not.toHaveBeenCalled();
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task.id]);
    });

    it('should filter out non-existent IDs', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Reorder with non-existent IDs
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task2.id, 'non-existent', task1.id]);
      });

      // Assert: Non-existent IDs ignored
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task2.id, task1.id]);
    });

    it('should deduplicate IDs preserving first occurrence', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Reorder with duplicates - first occurrence should win
      await act(async () => {
        await useTaskStore
          .getState()
          .reorderTasks([task2.id, task3.id, task2.id, task1.id, task3.id]);
      });

      // Assert: Deduplicated order (first occurrences only)
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task2.id, task3.id, task1.id]);
    });

    it('should update order field sequentially', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task3.id, task1.id, task2.id]);
      });

      // Assert: Sequential order values
      const state = useTaskStore.getState();
      expect(state.tasks[task3.id]?.order).toBe(0);
      expect(state.tasks[task1.id]?.order).toBe(1);
      expect(state.tasks[task2.id]?.order).toBe(2);
    });

    it('should persist to IndexedDB', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task2.id, task1.id]);
      });

      // Assert: Check IndexedDB
      const dbTask1 = await db.tasks.get(task1.id);
      const dbTask2 = await db.tasks.get(task2.id);
      expect(dbTask2?.order).toBe(0);
      expect(dbTask1?.order).toBe(1);
    });

    it('should rollback on IndexedDB failure', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Setup: Mock db.tasks.bulkPut to fail
      const mockError = new Error('IndexedDB write failed');
      vi.spyOn(db.tasks, 'bulkPut').mockRejectedValue(mockError);

      // Act & Assert
      await expect(
        act(async () => {
          await useTaskStore.getState().reorderTasks([task2.id, task1.id]);
        })
      ).rejects.toThrow('IndexedDB write failed');

      // Assert: Store state rolled back
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task1.id, task2.id]);
      expect(state.tasks[task1.id]?.order).toBe(0);
      expect(state.tasks[task2.id]?.order).toBe(1);
    });

    it('should only update tasks whose order changed', async () => {
      // Setup: Tasks with sequential order 0, 1, 2
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      const bulkPutSpy = vi.spyOn(db.tasks, 'bulkPut');

      // Act: Reorder in same order (no change)
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task1.id, task2.id, task3.id]);
      });

      // Assert: No DB call since order didn't change
      expect(bulkPutSpy).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // Order Persistence Tests
  // ==========================================================================
  describe('order persistence', () => {
    it('should persist order values through hydration cycle', async () => {
      const task1 = createTestTask({ title: 'First', order: 0 });
      const task2 = createTestTask({ title: 'Second', order: 1 });
      const task3 = createTestTask({ title: 'Third', order: 2 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Act: Reorder
      await act(async () => {
        await useTaskStore.getState().reorderTasks([task3.id, task1.id, task2.id]);
      });

      // Reset store and re-hydrate
      resetStore();

      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert: Order preserved
      const state = useTaskStore.getState();
      expect(state.taskIds).toEqual([task3.id, task1.id, task2.id]);
      expect(state.tasks[task3.id]?.order).toBe(0);
      expect(state.tasks[task1.id]?.order).toBe(1);
      expect(state.tasks[task2.id]?.order).toBe(2);
    });

    it('should load tasks sorted by order field', async () => {
      // Add tasks in random order to IndexedDB
      const task1 = createTestTask({ title: 'Third', order: 2 });
      const task2 = createTestTask({ title: 'First', order: 0 });
      const task3 = createTestTask({ title: 'Second', order: 1 });
      await db.tasks.bulkAdd([task1, task2, task3]);

      // Act
      await act(async () => {
        await useTaskStore.getState().hydrate();
      });

      // Assert: Tasks loaded in order
      const state = useTaskStore.getState();
      expect(state.taskIds[0]).toBe(task2.id); // order 0
      expect(state.taskIds[1]).toBe(task3.id); // order 1
      expect(state.taskIds[2]).toBe(task1.id); // order 2
      expect(state.tasks[state.taskIds[0]!]?.title).toBe('First');
      expect(state.tasks[state.taskIds[1]!]?.title).toBe('Second');
      expect(state.tasks[state.taskIds[2]!]?.title).toBe('Third');
    });
  });
});
