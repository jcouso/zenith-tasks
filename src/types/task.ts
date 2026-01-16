// src/types/task.ts
import type { RecurrenceRule } from './recurrence';

/** Task status representing different workflow stages */
export type TaskStatus = 'inbox' | 'today' | 'upcoming' | 'someday' | 'done' | 'archived';

/** Priority levels (P1 = urgent, P4 = low) */
export type TaskPriority = 'p1' | 'p2' | 'p3' | 'p4';

/** Subtask within a parent task */
export interface Subtask {
  readonly id: string;
  title: string;
  completed: boolean;
  order: number;
}

/** Timestamped note/comment on a task (immutable once created) */
export interface Note {
  readonly id: string;
  readonly content: string;
  readonly createdAt: string;
}

/** Main task entity */
export interface Task {
  readonly id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** ISO date string (YYYY-MM-DD). If null, dueTime must also be null. */
  dueDate: string | null;
  /** HH:mm format. Only valid when dueDate is set (enforced at runtime). */
  dueTime: string | null;
  tags: readonly string[];
  project: string | null;
  recurrence: RecurrenceRule | null;
  subtasks: readonly Subtask[];
  notes: readonly Note[];
  readonly createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  order: number;
  /** Status before task was marked done - used to restore when uncompleting */
  statusBeforeDone?: TaskStatus;
}

/** Input for creating subtasks (id auto-generated) */
export type CreateSubtaskInput = Omit<Subtask, 'id'>;

/** Input for creating notes (id and createdAt auto-generated) */
export type CreateNoteInput = Pick<Note, 'content'>;

/** Type for creating a new task (without auto-generated fields) */
export type CreateTaskInput = Omit<
  Task,
  'id' | 'createdAt' | 'updatedAt' | 'completedAt' | 'subtasks' | 'notes'
> & {
  subtasks?: CreateSubtaskInput[];
  notes?: CreateNoteInput[];
};

/** Type for updating an existing task (all fields optional except id) */
export type UpdateTaskInput = Partial<Omit<Task, 'id' | 'createdAt'>> & {
  readonly id: string;
};
