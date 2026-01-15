// src/lib/validation/taskSchema.ts

import { z } from 'zod';
import type {
  Task,
  TaskStatus,
  TaskPriority,
  Note,
  CreateTaskInput,
  UpdateTaskInput,
  CreateNoteInput,
} from '@/types';
import { TASK_CONSTRAINTS } from '@/types';
import {
  uuidSchema,
  nonEmptyString,
  isoDateSchema,
  isoTimestampSchema,
  timeSchema,
  tagSchema,
  projectNameSchema,
  nonNegativeIntegerSchema,
} from './helpers';
import { recurrenceRuleSchema } from './recurrenceSchema';
import { subtasksArraySchema, subtaskInputsArraySchema } from './subtaskSchema';

/**
 * Task status enum values.
 */
export const TASK_STATUSES = ['inbox', 'today', 'upcoming', 'someday', 'done', 'archived'] as const;

/**
 * Task priority enum values.
 */
export const TASK_PRIORITIES = ['p1', 'p2', 'p3', 'p4'] as const;

/**
 * Schema for task status validation.
 */
export const taskStatusSchema = z.enum(TASK_STATUSES);

/**
 * Schema for task priority validation.
 */
export const taskPrioritySchema = z.enum(TASK_PRIORITIES);

/**
 * Schema for tags array validation.
 * - Each tag validated by tagSchema
 * - Max 10 tags per task
 */
export const tagsArraySchema = z.array(tagSchema).max(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK, {
  message: `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK)} tags`,
});

// ============================================================================
// Note Schemas (co-located with task since notes don't exist independently)
// ============================================================================

/**
 * Schema for a complete note (including system fields).
 */
export const noteSchema = z.object({
  id: uuidSchema,
  content: nonEmptyString(1, undefined, 'Note content'),
  createdAt: isoTimestampSchema,
});

/**
 * Schema for creating a new note (without system fields).
 */
export const noteInputSchema = z.object({
  content: nonEmptyString(1, undefined, 'Note content'),
});

/**
 * Schema for notes array.
 */
export const notesArraySchema = z.array(noteSchema);

/**
 * Schema for note inputs array.
 */
export const noteInputsArraySchema = z.array(noteInputSchema);

// ============================================================================
// Task Schemas
// ============================================================================

/**
 * Schema for a complete task (including all system fields).
 * Used for validating tasks retrieved from storage.
 */
export const taskSchema = z
  .object({
    id: uuidSchema,
    title: nonEmptyString(
      TASK_CONSTRAINTS.TITLE_MIN_LENGTH,
      TASK_CONSTRAINTS.TITLE_MAX_LENGTH,
      'Task title'
    ),
    description: z
      .string()
      .max(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH, {
        message: `Description must be at most ${String(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH)} characters`,
      })
      .nullable(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    dueDate: isoDateSchema.nullable(),
    dueTime: timeSchema.nullable(),
    tags: tagsArraySchema,
    project: projectNameSchema.nullable(),
    recurrence: recurrenceRuleSchema.nullable(),
    subtasks: subtasksArraySchema,
    notes: notesArraySchema,
    createdAt: isoTimestampSchema,
    updatedAt: isoTimestampSchema,
    completedAt: isoTimestampSchema.nullable(),
    order: nonNegativeIntegerSchema,
  })
  .refine(
    (data) => {
      // dueTime requires dueDate to be set
      if (data.dueTime !== null && data.dueDate === null) {
        return false;
      }
      return true;
    },
    {
      message: 'Due time requires a due date to be set first',
      path: ['dueTime'],
    }
  );

/**
 * Schema for task creation input.
 * Required: title
 * Optional: all other fields (with sensible defaults applied at creation time)
 */
export const taskInputSchema = z
  .object({
    title: nonEmptyString(
      TASK_CONSTRAINTS.TITLE_MIN_LENGTH,
      TASK_CONSTRAINTS.TITLE_MAX_LENGTH,
      'Task title'
    ),
    description: z
      .string()
      .max(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH, {
        message: `Description must be at most ${String(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH)} characters`,
      })
      .nullable()
      .optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    dueDate: isoDateSchema.nullable().optional(),
    dueTime: timeSchema.nullable().optional(),
    tags: tagsArraySchema.optional(),
    project: projectNameSchema.nullable().optional(),
    recurrence: recurrenceRuleSchema.nullable().optional(),
    subtasks: subtaskInputsArraySchema.optional(),
    notes: noteInputsArraySchema.optional(),
    order: nonNegativeIntegerSchema.optional(),
  })
  .refine(
    (data) => {
      // dueTime requires dueDate to be set (if both are provided)
      if (data.dueTime !== null && data.dueTime !== undefined) {
        if (data.dueDate === null || data.dueDate === undefined) {
          return false;
        }
      }
      return true;
    },
    {
      message: 'Due time requires a due date to be set first',
      path: ['dueTime'],
    }
  );

/**
 * Schema for task update input.
 * All fields are optional. Only provided fields will be updated.
 */
export const taskUpdateSchema = z
  .object({
    id: uuidSchema,
    title: nonEmptyString(
      TASK_CONSTRAINTS.TITLE_MIN_LENGTH,
      TASK_CONSTRAINTS.TITLE_MAX_LENGTH,
      'Task title'
    ).optional(),
    description: z
      .string()
      .max(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH, {
        message: `Description must be at most ${String(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH)} characters`,
      })
      .nullable()
      .optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    dueDate: isoDateSchema.nullable().optional(),
    dueTime: timeSchema.nullable().optional(),
    tags: tagsArraySchema.optional(),
    project: projectNameSchema.nullable().optional(),
    recurrence: recurrenceRuleSchema.nullable().optional(),
    subtasks: subtasksArraySchema.optional(),
    notes: notesArraySchema.optional(),
    updatedAt: isoTimestampSchema.optional(),
    completedAt: isoTimestampSchema.nullable().optional(),
    order: nonNegativeIntegerSchema.optional(),
  })
  .refine(
    (data) => {
      // If dueTime is being set, dueDate must also be set or already present
      // Note: This validation is partial; full validation happens at the service layer
      // where we have access to the existing task data
      if (data.dueTime !== null && data.dueTime !== undefined) {
        if (data.dueDate === null) {
          return false;
        }
      }
      return true;
    },
    {
      message: 'Due time requires a due date to be set first',
      path: ['dueTime'],
    }
  );

/**
 * Factory function to create task input schema with default status.
 * Useful for setting default status based on view context (e.g., "today" view creates tasks with status "today").
 *
 * @param defaults - Default values to apply
 */
export function createTaskInputSchema(defaults?: { status?: TaskStatus; priority?: TaskPriority }) {
  return taskInputSchema.transform((data) => ({
    ...data,
    status: data.status ?? defaults?.status ?? 'inbox',
    priority: data.priority ?? defaults?.priority ?? 'p4',
  }));
}

// Compile-time type alignment checks (void usage to satisfy no-unused-vars)
void ({} as z.infer<typeof taskSchema> satisfies Task);
void ({} as z.infer<typeof noteSchema> satisfies Note);
void ({} as z.infer<typeof noteInputSchema> satisfies CreateNoteInput);

// Note: CreateTaskInput and UpdateTaskInput have slightly different structures
// (subtasks/notes use input types), so we verify the relationship is compatible
export type CreateTaskInputCheck =
  z.infer<typeof taskInputSchema> extends Partial<Omit<CreateTaskInput, 'subtasks' | 'notes'>>
    ? true
    : never;
export type UpdateTaskInputCheck =
  z.infer<typeof taskUpdateSchema> extends Pick<UpdateTaskInput, 'id'> ? true : never;

// Export inferred types
export type TaskInput = z.infer<typeof taskInputSchema>;
export type TaskUpdate = z.infer<typeof taskUpdateSchema>;
export type NoteInput = z.infer<typeof noteInputSchema>;
