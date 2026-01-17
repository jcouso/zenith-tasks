// src/stores/taskStore.ts
import { create } from 'zustand';
import { db } from '@/lib/db';
import { generateUUID } from '@/lib/utils/uuid';
import { addDays, formatISODate } from '@/lib/utils/dates';
import { reorderByIndex, normalizeOrder } from '@/lib/utils/reorder';
import { tagsEqual, deduplicateTags, normalizeTag } from '@/lib/utils/tags';
import { useUIStore } from './uiStore';
import type {
  Task,
  TaskStore,
  StoreCreateTaskInput,
  TaskUpdates,
  TaskStatus,
  TaskPriority,
} from './types';

/**
 * Result from tag management operations (rename/delete).
 */
export interface TagManagementResult {
  /** Number of tasks affected by the operation */
  affected: number;
}

/**
 * Applies completion timestamp logic based on status changes.
 * Sets completedAt when transitioning to 'done', clears it when leaving 'done'.
 */
function applyCompletionTimestamp(
  task: Task,
  updates: TaskUpdates,
  now: string
): { completedAt: string | null } | Record<string, never> {
  if (updates.status === 'done' && task.status !== 'done') {
    return { completedAt: now };
  }
  if (updates.status && updates.status !== 'done' && task.status === 'done') {
    return { completedAt: null };
  }
  return {};
}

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
      // Notify uiStore of the new task for enter animation
      useUIStore.getState().setJustCreatedTaskId(task.id);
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

    const now = new Date().toISOString();
    const updatedTask: Task = {
      ...existingTask,
      ...updates,
      ...applyCompletionTimestamp(existingTask, updates, now),
      // Preserve immutable fields regardless of updates
      id: existingTask.id,
      createdAt: existingTask.createdAt,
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

  // Mark a task as completed (stores statusBeforeDone for restoration)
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
      // Store current status for restoration when uncompleting
      statusBeforeDone: task.status,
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

  // Revert a completed task to its previous status (or specified status, or inbox as fallback)
  uncompleteTask: async (id: string, targetStatus?: TaskStatus): Promise<Task> => {
    const { tasks } = get();
    const task = tasks[id];

    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    // Not completed - no-op
    if (task.status !== 'done') {
      return task;
    }

    // Determine target status: explicit param > statusBeforeDone > 'inbox'
    const resolvedStatus = targetStatus ?? task.statusBeforeDone ?? 'inbox';

    const now = new Date().toISOString();
    // Destructure to omit statusBeforeDone (clear it since task is no longer done)
    const { statusBeforeDone: _omit, ...taskWithoutStatusBeforeDone } = task;
    const updatedTask: Task = {
      ...taskWithoutStatusBeforeDone,
      status: resolvedStatus,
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

  // Set task priority
  setPriority: async (id: string, priority: TaskPriority): Promise<Task> => {
    const { tasks } = get();
    const task = tasks[id];

    if (!task) {
      throw new Error(`Task not found: ${id}`);
    }

    // Same priority - no-op
    if (task.priority === priority) {
      return task;
    }

    const now = new Date().toISOString();
    const updatedTask: Task = {
      ...task,
      priority,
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

  // Bulk delete multiple tasks
  bulkDelete: async (ids: string[]): Promise<void> => {
    if (ids.length === 0) return;

    const { tasks: previousTasks, taskIds: previousTaskIds } = get();

    // Filter to only existing task IDs
    const existingIds = ids.filter((id) => previousTasks[id]);
    if (existingIds.length === 0) return;

    // Build new state without the deleted tasks
    const idsToRemove = new Set(existingIds);
    const newTasks = Object.fromEntries(
      Object.entries(previousTasks).filter(([id]) => !idsToRemove.has(id))
    );
    const newTaskIds = previousTaskIds.filter((id) => !idsToRemove.has(id));

    // Optimistic update
    set({ tasks: newTasks, taskIds: newTaskIds });

    // Persist with rollback on failure
    try {
      await db.tasks.bulkDelete(existingIds);
    } catch (error) {
      set({ tasks: previousTasks, taskIds: previousTaskIds });
      throw error;
    }
  },

  // Bulk update multiple tasks with the same updates
  bulkUpdate: async (ids: string[], updates: TaskUpdates): Promise<Task[]> => {
    if (ids.length === 0) return [];

    const { tasks: previousTasks, taskIds } = get();
    const now = new Date().toISOString();

    // Filter to only existing task IDs
    const existingIds = ids.filter((id) => previousTasks[id]);
    if (existingIds.length === 0) return [];

    // Build updated tasks array (existingIds are already filtered to existing tasks)
    const updatedTasks: Task[] = existingIds
      .map((id) => previousTasks[id])
      .filter((task): task is Task => task !== undefined)
      .map((task) => ({
        ...task,
        ...updates,
        ...applyCompletionTimestamp(task, updates, now),
        // Preserve immutable fields
        id: task.id,
        createdAt: task.createdAt,
        updatedAt: now,
      }));

    // Build new tasks map
    const newTasks = { ...previousTasks };
    updatedTasks.forEach((task) => {
      newTasks[task.id] = task;
    });

    // Optimistic update
    set({ tasks: newTasks, taskIds });

    // Persist with rollback on failure
    try {
      await db.tasks.bulkPut(updatedTasks);
    } catch (error) {
      set({ tasks: previousTasks, taskIds });
      throw error;
    }

    return updatedTasks;
  },

  // Move a task to a specific index
  moveTask: async (id: string, toIndex: number): Promise<void> => {
    const { tasks: previousTasks, taskIds: previousTaskIds } = get();

    const task = previousTasks[id];
    if (!task) return;

    const currentIndex = previousTaskIds.indexOf(id);
    if (currentIndex === -1) return;

    // Clamp index to valid range
    const clampedIndex = Math.max(0, Math.min(toIndex, previousTaskIds.length - 1));
    if (currentIndex === clampedIndex) return;

    // Build new taskIds array with moved task
    const newTaskIds = [...previousTaskIds];
    newTaskIds.splice(currentIndex, 1);
    newTaskIds.splice(clampedIndex, 0, id);

    const now = new Date().toISOString();
    const newTasks = { ...previousTasks };
    const tasksToUpdate: Task[] = [];

    // Update order field only for tasks whose order changed
    newTaskIds.forEach((taskId, index) => {
      const existingTask = newTasks[taskId];
      if (existingTask && existingTask.order !== index) {
        const updated = { ...existingTask, order: index, updatedAt: now };
        newTasks[taskId] = updated;
        tasksToUpdate.push(updated);
      }
    });

    // Optimistic update
    set({ tasks: newTasks, taskIds: newTaskIds });

    // Persist with rollback on failure
    try {
      if (tasksToUpdate.length > 0) {
        await db.tasks.bulkPut(tasksToUpdate);
      }
    } catch (error) {
      set({ tasks: previousTasks, taskIds: previousTaskIds });
      throw error;
    }
  },

  // Reorder tasks according to provided ID array
  reorderTasks: async (orderedIds: string[]): Promise<void> => {
    const { tasks: previousTasks, taskIds: previousTaskIds } = get();

    if (orderedIds.length === 0) return;

    // Deduplicate while preserving first occurrence order, filter out non-existent IDs
    const seen = new Set<string>();
    const deduplicatedIds = orderedIds.filter((id) => {
      if (seen.has(id) || !previousTasks[id]) return false;
      seen.add(id);
      return true;
    });

    if (deduplicatedIds.length === 0) return;

    // Build new order: provided IDs first, then remaining IDs in their original relative order
    const orderedSet = new Set(deduplicatedIds);
    const remainingIds = previousTaskIds.filter((id) => !orderedSet.has(id));
    const newTaskIds = [...deduplicatedIds, ...remainingIds];

    const now = new Date().toISOString();
    const newTasks = { ...previousTasks };
    const tasksToUpdate: Task[] = [];

    // Update order field only for tasks whose order changed
    newTaskIds.forEach((taskId, index) => {
      const existingTask = newTasks[taskId];
      if (existingTask && existingTask.order !== index) {
        const updated = { ...existingTask, order: index, updatedAt: now };
        newTasks[taskId] = updated;
        tasksToUpdate.push(updated);
      }
    });

    // Optimistic update
    set({ tasks: newTasks, taskIds: newTaskIds });

    // Persist with rollback on failure
    try {
      if (tasksToUpdate.length > 0) {
        await db.tasks.bulkPut(tasksToUpdate);
      }
    } catch (error) {
      set({ tasks: previousTasks, taskIds: previousTaskIds });
      throw error;
    }
  },

  // Reorder tasks within a specific view (handles filtered/partial views safely)
  reorderTasksInView: async (_viewId: string, orderedVisibleIds: string[]): Promise<void> => {
    const { tasks: previousTasks, taskIds: previousTaskIds } = get();

    if (orderedVisibleIds.length === 0) return;

    // Build set of visible IDs for O(1) lookup
    const visibleSet = new Set(orderedVisibleIds);

    // Validate all visible IDs exist
    const validVisibleIds = orderedVisibleIds.filter((id) => previousTasks[id]);
    if (validVisibleIds.length === 0) return;

    // Separate tasks into visible and non-visible
    const nonVisibleIds = previousTaskIds.filter((id) => !visibleSet.has(id));

    // Build new task order:
    // 1. Visible tasks in the new order (at the front)
    // 2. Non-visible tasks retain their relative order (at the end)
    const newTaskIds = [...validVisibleIds, ...nonVisibleIds];

    const now = new Date().toISOString();
    const newTasks = { ...previousTasks };
    const tasksToUpdate: Task[] = [];

    // Update order field for all tasks to reflect new positions
    newTaskIds.forEach((taskId, index) => {
      const existingTask = newTasks[taskId];
      if (existingTask && existingTask.order !== index) {
        const updated = { ...existingTask, order: index, updatedAt: now };
        newTasks[taskId] = updated;
        tasksToUpdate.push(updated);
      }
    });

    // Optimistic update
    set({ tasks: newTasks, taskIds: newTaskIds });

    // Persist with atomic transaction and rollback on failure
    try {
      if (tasksToUpdate.length > 0) {
        await db.transaction('rw', db.tasks, async () => {
          await db.tasks.bulkPut(tasksToUpdate);
        });
      }
    } catch (error) {
      // Rollback to previous state
      set({ tasks: previousTasks, taskIds: previousTaskIds });
      throw error;
    }
  },

  // Move a task to a different status (cross-view drag)
  moveTaskToStatus: async (taskId: string, targetStatus: TaskStatus): Promise<void> => {
    const { tasks: previousTasks, taskIds } = get();
    const task = previousTasks[taskId];

    // Guard: task not found, already at target status, or immovable status
    if (!task) return;
    if (task.status === targetStatus) return;
    if (task.status === 'done' || task.status === 'archived') return;

    const now = new Date().toISOString();

    // Compute next order: append to end of tasks with target status
    const tasksWithTargetStatus = taskIds
      .map((id) => previousTasks[id])
      .filter((t): t is Task => t?.status === targetStatus);
    const maxOrder =
      tasksWithTargetStatus.length > 0
        ? Math.max(...tasksWithTargetStatus.map((t) => t.order))
        : -1;
    const newOrder = maxOrder + 1;

    // Build updates
    const updates: Partial<Task> = {
      status: targetStatus,
      updatedAt: now,
      order: newOrder,
    };

    // For 'upcoming' target, set dueDate to tomorrow if none exists
    if (targetStatus === 'upcoming' && !task.dueDate) {
      updates.dueDate = formatISODate(addDays(new Date(), 1));
    }

    const updatedTask: Task = {
      ...task,
      ...updates,
    };

    // Optimistic update
    set((state) => ({
      tasks: { ...state.tasks, [taskId]: updatedTask },
    }));

    // Persist with rollback on failure
    try {
      await db.transaction('rw', db.tasks, async () => {
        await db.tasks.put(updatedTask);
      });
    } catch (error) {
      // Rollback to previous state
      set({ tasks: previousTasks, taskIds });
      throw error;
    }
  },

  // Reorder subtasks within a task
  reorderSubtasks: async (taskId: string, fromIndex: number, toIndex: number): Promise<void> => {
    const { tasks: previousTasks } = get();
    const task = previousTasks[taskId];

    // Guard: task must exist
    if (!task) return;

    // Guard: indices must be within bounds
    if (fromIndex < 0 || fromIndex >= task.subtasks.length) return;
    if (toIndex < 0 || toIndex >= task.subtasks.length) return;

    // Guard: no-op if same index
    if (fromIndex === toIndex) return;

    // Perform reorder using utility function
    const { items: reorderedSubtasks, changed } = reorderByIndex(
      [...task.subtasks],
      fromIndex,
      toIndex
    );
    if (!changed) return;

    // Normalize order values to 0..n-1
    const normalizedSubtasks = normalizeOrder(reorderedSubtasks);

    const now = new Date().toISOString();
    const updatedTask: Task = {
      ...task,
      subtasks: normalizedSubtasks,
      updatedAt: now,
    };

    // Optimistic update
    set((state) => ({
      tasks: { ...state.tasks, [taskId]: updatedTask },
    }));

    // Persist with atomic transaction and rollback on failure
    try {
      await db.transaction('rw', db.tasks, async () => {
        await db.tasks.put(updatedTask);
      });
    } catch (error) {
      // Rollback to previous state
      set({ tasks: previousTasks });
      throw error;
    }
  },

  // Rename a tag across all tasks
  renameTag: async (oldName: string, newName: string): Promise<TagManagementResult> => {
    const normalizedOld = normalizeTag(oldName);
    const normalizedNew = normalizeTag(newName);

    // Validate new name is not empty
    if (!normalizedNew) {
      throw new Error('Tag name cannot be empty');
    }

    // No-op if same tag (case-insensitive)
    if (tagsEqual(normalizedOld, normalizedNew)) {
      return { affected: 0 };
    }

    const { tasks: previousTasks, taskIds } = get();

    // Find all tasks that have the old tag
    const affectedTasks = taskIds
      .map((id) => previousTasks[id])
      .filter((task): task is Task => task !== undefined && task.status !== 'archived')
      .filter((task) => task.tags.some((tag) => tagsEqual(tag, normalizedOld)));

    if (affectedTasks.length === 0) {
      return { affected: 0 };
    }

    const now = new Date().toISOString();

    // Build updated tasks with deduplication (handles merge with existing tags)
    const updatedTasks: Task[] = affectedTasks.map((task) => ({
      ...task,
      tags: deduplicateTags(
        task.tags.map((t) => (tagsEqual(t, normalizedOld) ? newName.trim() : t))
      ),
      updatedAt: now,
    }));

    // Build new tasks map
    const newTasks = { ...previousTasks };
    for (const task of updatedTasks) {
      newTasks[task.id] = task;
    }

    // Optimistic update
    set({ tasks: newTasks });

    // Persist with atomic transaction and rollback on failure
    try {
      await db.transaction('rw', db.tasks, async () => {
        await db.tasks.bulkPut(updatedTasks);
      });
    } catch (error) {
      // Rollback to previous state
      set({ tasks: previousTasks });
      throw error;
    }

    return { affected: affectedTasks.length };
  },

  // Delete a tag from all tasks
  deleteTag: async (tagName: string): Promise<TagManagementResult> => {
    const normalized = normalizeTag(tagName);

    if (!normalized) {
      return { affected: 0 };
    }

    const { tasks: previousTasks, taskIds } = get();

    // Find all tasks that have this tag
    const affectedTasks = taskIds
      .map((id) => previousTasks[id])
      .filter((task): task is Task => task !== undefined && task.status !== 'archived')
      .filter((task) => task.tags.some((tag) => tagsEqual(tag, normalized)));

    if (affectedTasks.length === 0) {
      return { affected: 0 };
    }

    const now = new Date().toISOString();

    // Build updated tasks with tag removed
    const updatedTasks: Task[] = affectedTasks.map((task) => ({
      ...task,
      tags: task.tags.filter((t) => !tagsEqual(t, normalized)),
      updatedAt: now,
    }));

    // Build new tasks map
    const newTasks = { ...previousTasks };
    for (const task of updatedTasks) {
      newTasks[task.id] = task;
    }

    // Optimistic update
    set({ tasks: newTasks });

    // Persist with atomic transaction and rollback on failure
    try {
      await db.transaction('rw', db.tasks, async () => {
        await db.tasks.bulkPut(updatedTasks);
      });
    } catch (error) {
      // Rollback to previous state
      set({ tasks: previousTasks });
      throw error;
    }

    return { affected: affectedTasks.length };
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

/**
 * Select all unique tags across all tasks, sorted alphabetically.
 * Used for tag autocomplete suggestions.
 *
 * Note: This selector iterates through all tasks to build the unique tag set.
 * For better performance with large task counts, consider maintaining a
 * separate tag index in state that's updated incrementally on mutations.
 */
export const selectAllUniqueTags = (state: TaskStore): string[] => {
  const tagSet = new Set<string>();
  for (const id of state.taskIds) {
    const task = state.tasks[id];
    if (task) {
      for (const tag of task.tags) {
        tagSet.add(tag);
      }
    }
  }
  return Array.from(tagSet).sort();
};
