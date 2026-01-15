// src/stores/types.ts
import type { Task, TaskStatus, TaskPriority, Subtask, Note, RecurrenceRule } from '@/types';

// Re-export for convenience
export type { Task, TaskStatus, TaskPriority, Subtask, Note, RecurrenceRule };

/**
 * Input type for creating tasks via the store.
 * Minimal required fields with sensible defaults applied by the store.
 */
export interface StoreCreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  dueTime?: string | null;
  tags?: string[];
  project?: string | null;
  recurrence?: RecurrenceRule | null;
}

/**
 * Fields that can be updated on a task.
 * Excludes immutable fields: id, createdAt, completedAt (managed by actions).
 */
export type TaskUpdates = Partial<Omit<Task, 'id' | 'createdAt' | 'completedAt'>>;

/**
 * Store state shape.
 */
export interface TaskState {
  /** Map of task id to task for O(1) lookups */
  tasks: Record<string, Task>;
  /** Ordered array of task ids */
  taskIds: string[];
  /** True while loading tasks from IndexedDB */
  isLoading: boolean;
  /** True once hydration has completed (success or failure) */
  isHydrated: boolean;
  /** Error from hydration, if any */
  hydrateError: Error | null;
}

/**
 * Store actions for task management.
 */
export interface TaskActions {
  /** Load tasks from IndexedDB into the store */
  hydrate: () => Promise<void>;
  /** Create a new task with defaults applied */
  createTask: (input: StoreCreateTaskInput) => Promise<Task>;
  /** Update an existing task's fields */
  updateTask: (id: string, updates: TaskUpdates) => Promise<Task>;
  /** Delete a task by id */
  deleteTask: (id: string) => Promise<void>;
  /** Mark a task as completed */
  completeTask: (id: string) => Promise<Task>;
  /** Revert a completed task to a specified status */
  uncompleteTask: (id: string, targetStatus?: TaskStatus) => Promise<Task>;
  /** Synchronous getter for a task by id */
  getTask: (id: string) => Task | undefined;
  /**
   * Deletes multiple tasks. Non-existent IDs are silently skipped.
   */
  bulkDelete: (ids: string[]) => Promise<void>;
  /**
   * Applies updates to multiple tasks. Non-existent IDs are skipped.
   * Returns array of successfully updated tasks.
   */
  bulkUpdate: (ids: string[], updates: TaskUpdates) => Promise<Task[]>;
  /**
   * Moves a task to a specific index. Clamps index to valid range.
   * Does nothing if task doesn't exist or is already at target position.
   */
  moveTask: (id: string, toIndex: number) => Promise<void>;
  /**
   * Reorders tasks according to provided ID array.
   * Duplicates are deduplicated (first occurrence kept).
   * IDs not in the array retain their relative positions after provided IDs.
   */
  reorderTasks: (orderedIds: string[]) => Promise<void>;
}

/**
 * Complete task store type combining state and actions.
 */
export type TaskStore = TaskState & TaskActions;
