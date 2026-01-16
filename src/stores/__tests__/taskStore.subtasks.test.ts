// src/stores/__tests__/taskStore.subtasks.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from '@testing-library/react';
import { useTaskStore } from '../taskStore';
import { db } from '@/lib/db';
import type { Task, Subtask } from '../types';

// Helper to create a test subtask
function createTestSubtask(overrides: Partial<Subtask> = {}, index = 0): Subtask {
  return {
    id: `subtask-${String(index)}-${String(Date.now())}`,
    title: `Subtask ${String(index + 1)}`,
    completed: false,
    order: index,
    ...overrides,
  };
}

// Helper to create a test task with subtasks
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

describe('taskStore.reorderSubtasks', () => {
  beforeEach(async () => {
    await db.tasks.clear();
    resetStore();
  });

  afterEach(async () => {
    await db.tasks.clear();
    vi.restoreAllMocks();
  });

  it('reorders subtasks by moving an item from higher to lower index', async () => {
    // Setup: Create task with 4 subtasks
    const subtasks = [
      createTestSubtask({}, 0),
      createTestSubtask({}, 1),
      createTestSubtask({}, 2),
      createTestSubtask({}, 3),
    ];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Move subtask from index 2 to index 0
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 2, 0);
    });

    // Assert
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask).toBeDefined();
    expect(updatedTask!.subtasks.map((s) => s.id)).toEqual([
      subtasks[2]!.id,
      subtasks[0]!.id,
      subtasks[1]!.id,
      subtasks[3]!.id,
    ]);
  });

  it('reorders subtasks by moving an item from lower to higher index', async () => {
    // Setup: Create task with 4 subtasks
    const subtasks = [
      createTestSubtask({}, 0),
      createTestSubtask({}, 1),
      createTestSubtask({}, 2),
      createTestSubtask({}, 3),
    ];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Move subtask from index 0 to index 2
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 2);
    });

    // Assert
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask).toBeDefined();
    expect(updatedTask!.subtasks.map((s) => s.id)).toEqual([
      subtasks[1]!.id,
      subtasks[2]!.id,
      subtasks[0]!.id,
      subtasks[3]!.id,
    ]);
  });

  it('persists new order atomically to IndexedDB', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1), createTestSubtask({}, 2)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 2);
    });

    // Assert: Check IndexedDB directly
    const dbTask = await db.tasks.get(task.id);
    expect(dbTask).toBeDefined();
    expect(dbTask!.subtasks.map((s) => s.id)).toEqual([
      subtasks[1]!.id,
      subtasks[2]!.id,
      subtasks[0]!.id,
    ]);
  });

  it('normalizes order values to 0..n-1 sequence', async () => {
    // Setup: Create task with subtasks that have non-sequential order
    const subtasks = [
      createTestSubtask({ order: 5 }, 0),
      createTestSubtask({ order: 10 }, 1),
      createTestSubtask({ order: 15 }, 2),
    ];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 2, 0);
    });

    // Assert: Order values should be normalized
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask).toBeDefined();
    expect(updatedTask!.subtasks.map((s) => s.order)).toEqual([0, 1, 2]);
  });

  it('does nothing for non-existent task (validation)', async () => {
    // Setup: Hydrate empty store
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Try to reorder subtasks on non-existent task
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks('non-existent-task', 0, 1);
    });

    // Assert: No error, state unchanged
    const state = useTaskStore.getState();
    expect(Object.keys(state.tasks)).toHaveLength(0);
  });

  it('does nothing for invalid fromIndex (validation)', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Try with invalid fromIndex
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, -1, 0);
    });

    // Assert: Order unchanged
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.subtasks.map((s) => s.id)).toEqual([subtasks[0]!.id, subtasks[1]!.id]);
  });

  it('does nothing for invalid toIndex (validation)', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Try with invalid toIndex (out of bounds)
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 10);
    });

    // Assert: Order unchanged
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.subtasks.map((s) => s.id)).toEqual([subtasks[0]!.id, subtasks[1]!.id]);
  });

  it('does nothing when fromIndex equals toIndex (no-op)', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    const originalUpdatedAt = task.updatedAt;

    // Act: Same index
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 1, 1);
    });

    // Assert: Task not updated (updatedAt unchanged in store)
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.updatedAt).toBe(originalUpdatedAt);
  });

  it('rolls back on persist failure', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1), createTestSubtask({}, 2)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Mock database failure
    const mockError = new Error('Database error');
    vi.spyOn(db, 'transaction').mockImplementation(() => {
      throw mockError;
    });

    // Act & Assert: Should throw and rollback
    await act(async () => {
      await expect(useTaskStore.getState().reorderSubtasks(task.id, 0, 2)).rejects.toThrow(
        'Database error'
      );
    });

    // Assert: State should be rolled back
    const state = useTaskStore.getState();
    const rolledBackTask = state.tasks[task.id];
    expect(rolledBackTask!.subtasks.map((s) => s.id)).toEqual([
      subtasks[0]!.id,
      subtasks[1]!.id,
      subtasks[2]!.id,
    ]);
  });

  it('multiple reorders in sequence produce correct final order', async () => {
    // Setup
    const subtasks = [
      createTestSubtask({ id: 'a' }, 0),
      createTestSubtask({ id: 'b' }, 1),
      createTestSubtask({ id: 'c' }, 2),
      createTestSubtask({ id: 'd' }, 3),
    ];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Multiple reorders
    // [a, b, c, d] -> Move c (2) to 0 -> [c, a, b, d]
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 2, 0);
    });

    // [c, a, b, d] -> Move d (3) to 1 -> [c, d, a, b]
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 3, 1);
    });

    // [c, d, a, b] -> Move b (3) to 0 -> [b, c, d, a]
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 3, 0);
    });

    // Assert
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.subtasks.map((s) => s.id)).toEqual(['b', 'c', 'd', 'a']);
  });

  it('updates updatedAt timestamp after reorder', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0), createTestSubtask({}, 1)];
    const originalDate = '2025-01-01T00:00:00.000Z';
    const task = createTestTask({ subtasks, updatedAt: originalDate });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 1);
    });

    // Assert
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.updatedAt).not.toBe(originalDate);
    expect(new Date(updatedTask!.updatedAt).getTime()).toBeGreaterThan(
      new Date(originalDate).getTime()
    );
  });

  it('handles task with single subtask gracefully', async () => {
    // Setup
    const subtasks = [createTestSubtask({}, 0)];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Try to reorder in single-item list (should be no-op due to validation)
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 1);
    });

    // Assert: No change (toIndex out of bounds)
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.subtasks).toHaveLength(1);
  });

  it('handles task with empty subtasks array', async () => {
    // Setup
    const task = createTestTask({ subtasks: [] });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act: Try to reorder empty array (should be no-op)
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 0, 1);
    });

    // Assert: No error, no change
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];
    expect(updatedTask!.subtasks).toEqual([]);
  });

  it('preserves subtask properties during reorder', async () => {
    // Setup: Create subtasks with various properties
    const subtasks = [
      createTestSubtask({ id: 'first', title: 'First Task', completed: true, order: 0 }, 0),
      createTestSubtask({ id: 'second', title: 'Second Task', completed: false, order: 1 }, 1),
    ];
    const task = createTestTask({ subtasks });
    await db.tasks.add(task);
    await act(async () => {
      await useTaskStore.getState().hydrate();
    });

    // Act
    await act(async () => {
      await useTaskStore.getState().reorderSubtasks(task.id, 1, 0);
    });

    // Assert: Properties preserved, only order changed
    const state = useTaskStore.getState();
    const updatedTask = state.tasks[task.id];

    const firstSubtask = updatedTask!.subtasks[0]!;
    expect(firstSubtask.id).toBe('second');
    expect(firstSubtask.title).toBe('Second Task');
    expect(firstSubtask.completed).toBe(false);
    expect(firstSubtask.order).toBe(0);

    const secondSubtask = updatedTask!.subtasks[1]!;
    expect(secondSubtask.id).toBe('first');
    expect(secondSubtask.title).toBe('First Task');
    expect(secondSubtask.completed).toBe(true);
    expect(secondSubtask.order).toBe(1);
  });
});
