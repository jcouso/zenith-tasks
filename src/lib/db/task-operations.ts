// src/lib/db/task-operations.ts
import { db } from './schema';
import type { Task } from '@/types';

/**
 * Creates a new task in the database.
 * @returns The task id on success
 * @throws If a task with the same id already exists
 */
export async function createTask(task: Task): Promise<string> {
  return db.tasks.add(task);
}

/**
 * Retrieves a task by id.
 * @returns The task if found, undefined otherwise
 */
export async function getTask(id: string): Promise<Task | undefined> {
  return db.tasks.get(id);
}

/**
 * Updates a task by id.
 * @param id - Task id to update
 * @param updates - Partial task fields to update
 * @param options - Optional settings
 * @param options.preserveTimestamp - If true, don't auto-update updatedAt
 * @returns 1 if task was updated, 0 if task not found
 */
export async function updateTask(
  id: string,
  updates: Partial<Task>,
  options?: { preserveTimestamp?: boolean }
): Promise<number> {
  const finalUpdates = options?.preserveTimestamp
    ? updates
    : { ...updates, updatedAt: new Date().toISOString() };
  return db.tasks.update(id, finalUpdates);
}

/**
 * Deletes a task by id.
 * Does not throw if task doesn't exist.
 */
export async function deleteTask(id: string): Promise<void> {
  return db.tasks.delete(id);
}

/**
 * Retrieves all tasks from the database.
 */
export async function getAllTasks(): Promise<Task[]> {
  return db.tasks.toArray();
}

/**
 * Gets tasks filtered by status, sorted by order.
 */
export async function getTasksByStatus(status: Task['status']): Promise<Task[]> {
  return db.tasks.where('status').equals(status).sortBy('order');
}

/**
 * Gets tasks assigned to a specific project.
 * NOTE: Only returns tasks where project is non-null and matches.
 * For unassigned tasks, use getTasksWithoutProject().
 */
export async function getTasksByProject(project: string): Promise<Task[]> {
  return db.tasks.where('project').equals(project).sortBy('order');
}

/**
 * Gets tasks with no project assigned (project is null).
 * Uses filter since null values aren't indexed.
 */
export async function getTasksWithoutProject(): Promise<Task[]> {
  return db.tasks.filter((task) => task.project === null).sortBy('order');
}

/**
 * Gets tasks containing a specific tag.
 * Uses multi-entry index for efficient lookup.
 */
export async function getTasksByTag(tag: string): Promise<Task[]> {
  return db.tasks.where('tags').equals(tag).toArray();
}

/**
 * Gets tasks with dueDate before the given date.
 * NOTE: Tasks with dueDate: null are excluded (not indexed).
 */
export async function getTasksDueBefore(date: string): Promise<Task[]> {
  return db.tasks.where('dueDate').below(date).toArray();
}

/**
 * Gets tasks with exact dueDate.
 * NOTE: Tasks with dueDate: null are excluded (not indexed).
 */
export async function getTasksDueOn(date: string): Promise<Task[]> {
  return db.tasks.where('dueDate').equals(date).toArray();
}

/**
 * Creates multiple tasks in a single transaction.
 * @returns Array of created task ids
 * @throws If any task fails (e.g., duplicate id). On failure, no tasks are created.
 */
export async function bulkCreateTasks(tasks: Task[]): Promise<string[]> {
  return db.tasks.bulkAdd(tasks, { allKeys: true });
}

/**
 * Updates multiple tasks in a single transaction.
 * @returns Count of successfully updated tasks (not attempted updates).
 *          If a task id doesn't exist, it contributes 0 to the count.
 */
export async function bulkUpdateTasks(
  updates: { id: string; changes: Partial<Task> }[]
): Promise<number> {
  return db.transaction('rw', db.tasks, async () => {
    let count = 0;
    const now = new Date().toISOString();
    for (const { id, changes } of updates) {
      count += await db.tasks.update(id, { ...changes, updatedAt: now });
    }
    return count;
  });
}

/**
 * Deletes multiple tasks in a single operation.
 * Does not throw if some tasks don't exist.
 */
export async function bulkDeleteTasks(ids: string[]): Promise<void> {
  return db.tasks.bulkDelete(ids);
}

/**
 * Removes all tasks from the database.
 */
export async function clearAllTasks(): Promise<void> {
  return db.tasks.clear();
}

/**
 * Counts total number of tasks.
 */
export async function countTasks(): Promise<number> {
  return db.tasks.count();
}

/**
 * Counts tasks with a specific status.
 */
export async function countTasksByStatus(status: Task['status']): Promise<number> {
  return db.tasks.where('status').equals(status).count();
}
