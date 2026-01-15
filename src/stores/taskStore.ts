// src/stores/taskStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { generateUUID } from '@/lib/utils/uuid';
import type { Task, TaskStore, StoreCreateTaskInput, TaskUpdates, TaskStatus } from './types';

/**
 * Task store with CRUD operations and IndexedDB persistence.
 *
 * Design decisions:
 * - Normalized state with Record<string, Task> for O(1) lookups
 * - Separate taskIds array maintains insertion order
 * - Optimistic updates with rollback on IndexedDB failure
 * - All mutations go through explicit actions
 */
export const useTaskStore = create<TaskStore>((set, get) => ({
  // Initial state
  tasks: {},
  taskIds: [],
  isLoading: true,
  isHydrated: false,
  hydrateError: null,

  // Synchronous getter for a task by id
  getTask: (id: string): Task | undefined => {
    return get().tasks[id];
  },

  // Load tasks from IndexedDB
  hydrate: async (): Promise<void> => {
    set({ isLoading: true, hydrateError: null });

    try {
      // Use Dexie's native orderBy for efficient sorting
      const tasks = await db.tasks.orderBy('order').toArray();

      const tasksMap = tasks.reduce<Record<string, Task>>((acc, task) => {
        acc[task.id] = task;
        return acc;
      }, {});

      const taskIds = tasks.map((t) => t.id);

      set({
        tasks: tasksMap,
        taskIds,
        isLoading: false,
        isHydrated: true,
      });
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to hydrate tasks');
      console.error('Failed to hydrate tasks:', err);
      set({
        isLoading: false,
        isHydrated: true,
        hydrateError: err,
      });
    }
  },

  // Create a new task with defaults
  createTask: async (input: StoreCreateTaskInput): Promise<Task> => {
    const now = new Date().toISOString();
    const id = generateUUID();

    // Capture previous state before optimistic update
    const { tasks: previousTasks, taskIds: previousTaskIds } = get();

    // Build task with order based on current state
    const task: Task = {
      id,
      title: input.title,
      description: input.description ?? null,
      status: input.status ?? 'inbox',
      priority: input.priority ?? 'p4',
      dueDate: input.dueDate ?? null,
      dueTime: input.dueTime ?? null,
      tags: input.tags ?? [],
      project: input.project ?? null,
      recurrence: input.recurrence ?? null,
      subtasks: [],
      notes: [],
      createdAt: now,
      updatedAt: now,
      completedAt: null,
      order: previousTaskIds.length,
    };

    // Optimistic update
    set({
      tasks: { ...previousTasks, [id]: task },
      taskIds: [...previousTaskIds, id],
    });

    // Persist to IndexedDB with rollback on failure
    try {
      await db.tasks.add(task);
    } catch (error) {
      // Rollback optimistic update
      set({ tasks: previousTasks, taskIds: previousTaskIds });
      throw error;
    }

    return task;
  },

  // Update an existing task
  updateTask: async (id: string, updates: TaskUpdates): Promise<Task> => {
    const { tasks } = get();
    const existingTask = tasks[id];

    if (!existingTask) {
      throw new Error(`Task not found: ${id}`);
    }

    const updatedTask: Task = {
      ...existingTask,
      ...updates,
      // Preserve immutable fields regardless of updates
      id: existingTask.id,
      createdAt: existingTask.createdAt,
      updatedAt: new Date().toISOString(),
    };

    const previousTasks = tasks;

    // Optimistic update
    set((state) => ({
      tasks: { ...state.tasks, [id]: updatedTask },
    }));

    // Persist with rollback on failure
    try {
      await db.tasks.put(updatedTask);
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }

    return updatedTask;
  },

  // Delete a task
  deleteTask: async (id: string): Promise<void> => {
    const { tasks, taskIds } = get();

    if (!tasks[id]) {
      throw new Error(`Task not found: ${id}`);
    }

    const previousState = { tasks, taskIds };

    // Optimistic update
    set((state) => {
      const { [id]: _removed, ...remainingTasks } = state.tasks;
      return {
        tasks: remainingTasks,
        taskIds: state.taskIds.filter((taskId) => taskId !== id),
      };
    });

    // Persist with rollback on failure
    try {
      await db.tasks.delete(id);
    } catch (error) {
      set(previousState);
      throw error;
    }
  },

  // Mark a task as completed
  completeTask: async (id: string): Promise<Task> => {
    const { tasks } = get();
    const task = tasks[id];

    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    // Already completed - no-op
    if (task.status === 'done') {
      return task;
    }

    const now = new Date().toISOString();
    const updatedTask: Task = {
      ...task,
      status: 'done',
      completedAt: now,
      updatedAt: now,
    };

    const previousTasks = tasks;

    // Optimistic update
    set((state) => ({
      tasks: { ...state.tasks, [id]: updatedTask },
    }));

    // Persist with rollback on failure
    try {
      await db.tasks.put(updatedTask);
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }

    return updatedTask;
  },

  // Revert a completed task to a specified status
  uncompleteTask: async (id: string, targetStatus: TaskStatus = 'inbox'): Promise<Task> => {
    const { tasks } = get();
    const task = tasks[id];

    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    // Not completed - no-op
    if (task.status !== 'done') {
      return task;
    }

    const now = new Date().toISOString();
    const updatedTask: Task = {
      ...task,
      status: targetStatus,
      completedAt: null,
      updatedAt: now,
    };

    const previousTasks = tasks;

    // Optimistic update
    set((state) => ({
      tasks: { ...state.tasks, [id]: updatedTask },
    }));

    // Persist with rollback on failure
    try {
      await db.tasks.put(updatedTask);
    } catch (error) {
      set({ tasks: previousTasks });
      throw error;
    }

    return updatedTask;
  },
}));

// ============================================================================
// Selectors
// ============================================================================

/**
 * Select a task by id.
 * Returns undefined if not found.
 */
export const selectTaskById =
  (id: string) =>
  (state: TaskStore): Task | undefined =>
    state.tasks[id];

/**
 * Select all tasks in order.
 * Filters out any undefined values (defensive).
 */
export const selectAllTasks = (state: TaskStore): Task[] =>
  state.taskIds.map((id) => state.tasks[id]).filter((t): t is Task => t !== undefined);

/**
 * Select tasks by status in order.
 */
export const selectTasksByStatus =
  (status: TaskStatus) =>
  (state: TaskStore): Task[] =>
    state.taskIds.map((id) => state.tasks[id]).filter((t): t is Task => t?.status === status);
