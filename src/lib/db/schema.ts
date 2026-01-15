// src/lib/db/schema.ts
import Dexie, { type Table } from 'dexie';
import type { Task } from '@/types';

/**
 * TaskFlow database schema.
 *
 * Index Strategy:
 * - Simple indexes (status, priority, dueDate, project, order) for single-field queries
 * - Multi-entry index (*tags) for tag filtering
 * - Compound indexes for sorted filtered queries
 *
 * IMPORTANT: Compound indexes with nullable fields (dueDate, project) exclude
 * rows where those fields are null. Use simple indexes + in-memory sort for
 * queries that must include null values.
 */
export class TaskFlowDatabase extends Dexie {
  tasks!: Table<Task, string>;

  constructor() {
    super('taskflow');

    this.version(1).stores({
      tasks:
        'id, status, priority, dueDate, project, *tags, order, createdAt, updatedAt, completedAt, [status+order], [status+priority], [project+order]',
    });
  }
}

export const db = new TaskFlowDatabase();
