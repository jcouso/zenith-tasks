// src/lib/validation/importSchema.ts

/**
 * Import format versioning: Uses semver (major.minor)
 * - Major bump: Breaking changes requiring migration
 * - Minor bump: New optional fields, backward compatible
 *
 * Current version: 1.0
 */

import { z } from 'zod';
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
import { taskStatusSchema, taskPrioritySchema, TASK_STATUSES, TASK_PRIORITIES } from './taskSchema';
// subtaskSchema imported for reference but we use a more lenient importSubtaskSchema
// import { subtaskSchema } from './subtaskSchema';
import { recurrenceRuleSchema } from './recurrenceSchema';
import {
  mapTodoistPriority,
  mapTodoistStatus,
  parseTodoistDue,
  normalizeLabels,
} from '../import/todoist';
import type { TodoistDue } from '../import/todoist';

// ============================================================================
// Import Limits
// ============================================================================

/**
 * Maximum number of tasks allowed per JSON/Todoist import.
 * Prevents memory exhaustion and ensures reasonable performance.
 */
export const MAX_IMPORT_TASKS = 5000;

/**
 * Maximum number of lines allowed for plain text import.
 * Each non-empty line becomes a task title.
 */
export const MAX_TEXT_LINES = 10000;

// ============================================================================
// Import Options Schema
// ============================================================================

/**
 * Import mode options.
 * - 'merge': Add imported tasks to existing data
 * - 'replace': Replace all existing data with imported data
 */
export const importModeSchema = z.enum(['merge', 'replace']);

/**
 * Import source format options.
 */
export const importSourceSchema = z.enum(['json', 'todoist', 'text']);

/**
 * Schema for import configuration options.
 */
export const importOptionsSchema = z.object({
  /** How to handle existing data */
  mode: importModeSchema.default('merge'),
  /** Source format hint */
  source: importSourceSchema,
  /** Skip tasks with matching titles in existing data */
  skipDuplicates: z.boolean().default(false),
  /** Default status for imported tasks (default: 'inbox') */
  defaultStatus: taskStatusSchema.default('inbox'),
});

// ============================================================================
// Validation Error Schema
// ============================================================================

/**
 * Schema for a single import validation error.
 * Provides detailed information about what went wrong.
 */
export const importValidationErrorSchema = z.object({
  /** Field path where error occurred (e.g., "tasks[0].title") */
  path: z.string(),
  /** What was expected */
  expected: z.string(),
  /** What was actually received */
  actual: z.string(),
  /** User-friendly error message */
  message: z.string(),
});

/**
 * Schema for import validation result.
 * Wraps either successful validated data or an array of errors.
 */
export const importValidationResultSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    data: z.unknown(),
  }),
  z.object({
    success: z.literal(false),
    errors: z.array(importValidationErrorSchema),
  }),
]);

// ============================================================================
// Note Import Schema
// ============================================================================

/**
 * Schema for a note in imported data.
 */
export const importNoteSchema = z.object({
  id: uuidSchema.optional(),
  content: nonEmptyString(1, undefined, 'Note content'),
  createdAt: z.union([isoTimestampSchema, z.number()]).optional(),
});

// ============================================================================
// Subtask Import Schema
// ============================================================================

/**
 * Schema for a subtask in imported data.
 * More lenient than internal schema - id and order are optional.
 */
export const importSubtaskSchema = z.object({
  id: uuidSchema.optional(),
  title: nonEmptyString(1, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH, 'Subtask title'),
  completed: z.boolean().default(false),
  order: nonNegativeIntegerSchema.optional(),
});

// ============================================================================
// JSON Import Task Schema
// ============================================================================

/**
 * Schema for a single task in our native JSON import format.
 * More lenient than internal taskSchema:
 * - id is optional (will be generated if missing)
 * - order is optional (will be calculated if missing)
 * - timestamps accept both ISO strings and unix timestamps
 */
export const importTaskSchema = z
  .object({
    id: uuidSchema.optional(),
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
    status: taskStatusSchema.optional().default('inbox'),
    priority: taskPrioritySchema.optional().default('p4'),
    dueDate: isoDateSchema.nullable().optional(),
    dueTime: timeSchema.nullable().optional(),
    tags: z
      .array(tagSchema)
      .max(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK, {
        message: `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_TAGS_PER_TASK)} tags`,
      })
      .optional()
      .default([]),
    project: projectNameSchema.nullable().optional(),
    recurrence: recurrenceRuleSchema.nullable().optional(),
    subtasks: z
      .array(importSubtaskSchema)
      .max(TASK_CONSTRAINTS.MAX_SUBTASKS, {
        message: `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_SUBTASKS)} subtasks`,
      })
      .optional()
      .default([]),
    notes: z.array(importNoteSchema).optional().default([]),
    createdAt: z.union([isoTimestampSchema, z.number()]).optional(),
    updatedAt: z.union([isoTimestampSchema, z.number()]).optional(),
    completedAt: z.union([isoTimestampSchema, z.number()]).nullable().optional(),
    order: nonNegativeIntegerSchema.optional(),
  })
  .refine(
    (data) => {
      // dueTime requires dueDate to be set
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

// ============================================================================
// JSON Import Data Wrapper Schema
// ============================================================================

/**
 * Schema for the full JSON import payload.
 * Validates the wrapper structure and checks for duplicate IDs.
 */
export const jsonImportSchema = z
  .object({
    /** Format version for forward compatibility */
    version: z.string().min(1, { message: 'Version is required' }),
    /** When the export was created */
    exportedAt: isoTimestampSchema,
    /** Array of tasks to import */
    tasks: z.array(importTaskSchema).max(MAX_IMPORT_TASKS, {
      message: `Cannot import more than ${String(MAX_IMPORT_TASKS)} tasks at once`,
    }),
    /** Optional metadata for future extensibility */
    metadata: z
      .object({
        source: z.string().optional(),
        exportedBy: z.string().optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    // Check for duplicate task IDs
    const ids = data.tasks.map((task) => task.id).filter((id): id is string => id !== undefined);

    const seen = new Set<string>();
    const duplicates = new Set<string>();

    for (const id of ids) {
      if (seen.has(id)) {
        duplicates.add(id);
      }
      seen.add(id);
    }

    if (duplicates.size > 0) {
      const duplicateList = [...duplicates].join(', ');
      ctx.addIssue({
        code: 'custom',
        message: `Duplicate task IDs found: ${duplicateList}`,
        path: ['tasks'],
      });
    }
  });

// ============================================================================
// Todoist Format Schemas
// ============================================================================

/**
 * Schema for Todoist due date object.
 */
export const todoistDueSchema = z
  .object({
    date: z.string(),
    datetime: z.string().nullable().optional(),
    string: z.string().optional(),
    timezone: z.string().nullable().optional(),
    is_recurring: z.boolean().optional(),
  })
  .nullable()
  .optional();

/**
 * Schema for a single task from Todoist export.
 */
export const todoistTaskSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  content: nonEmptyString(1, TASK_CONSTRAINTS.TITLE_MAX_LENGTH, 'Task content'),
  description: z.string().max(TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH).optional().default(''),
  priority: z.number().min(1).max(4).optional().default(1),
  due: todoistDueSchema,
  labels: z.array(z.string()).optional().default([]),
  project_id: z.union([z.string(), z.number()]).optional(),
  project_name: z.string().optional(),
  checked: z.number().min(0).max(1).optional().default(0),
  child_order: nonNegativeIntegerSchema.optional(),
  section_id: z.union([z.string(), z.number()]).optional(),
  parent_id: z.union([z.string(), z.number()]).nullable().optional(),
});

/**
 * Schema for full Todoist export.
 * Handles both 'items' (API format) and 'tasks' (backup format) arrays.
 */
export const todoistImportSchema = z
  .object({
    items: z.array(todoistTaskSchema).optional(),
    tasks: z.array(todoistTaskSchema).optional(),
  })
  .refine(
    (data) => {
      const tasks = data.items ?? data.tasks ?? [];
      return tasks.length <= MAX_IMPORT_TASKS;
    },
    {
      message: `Cannot import more than ${String(MAX_IMPORT_TASKS)} tasks at once`,
      path: ['items'],
    }
  )
  .transform((data) => ({
    tasks: data.items ?? data.tasks ?? [],
  }));

// ============================================================================
// Plain Text Import Schema
// ============================================================================

/**
 * Schema for plain text import.
 * Each non-empty line becomes a task title.
 */
export const plainTextImportSchema = z
  .string()
  .transform((text) => {
    // Split by newlines and process
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  })
  .refine((lines) => lines.length <= MAX_TEXT_LINES, {
    message: `Cannot import more than ${String(MAX_TEXT_LINES)} lines at once`,
  })
  .refine((lines) => lines.every((line) => line.length <= TASK_CONSTRAINTS.TITLE_MAX_LENGTH), {
    message: `Each line must be at most ${String(TASK_CONSTRAINTS.TITLE_MAX_LENGTH)} characters`,
  });

// ============================================================================
// Transform Utilities
// ============================================================================

/**
 * Transforms a Todoist task to our internal import task format.
 */
export function todoistToImportTask(
  todoistTask: z.infer<typeof todoistTaskSchema>
): z.infer<typeof importTaskSchema> {
  const parsedDue = parseTodoistDue(todoistTask.due as TodoistDue | null | undefined);

  // Description has a default of '' in the schema, so we convert empty string to null
  const description = todoistTask.description !== '' ? todoistTask.description : null;
  // project_name is optional, use nullish coalescing to convert undefined to null
  const project = todoistTask.project_name ?? null;

  return {
    title: todoistTask.content,
    description,
    status: mapTodoistStatus(todoistTask.checked),
    priority: mapTodoistPriority(todoistTask.priority),
    dueDate: parsedDue.dueDate,
    dueTime: parsedDue.dueTime,
    tags: normalizeLabels(todoistTask.labels),
    project,
    recurrence: null, // Todoist recurrence is complex; skip for now
    subtasks: [],
    notes: [],
    order: todoistTask.child_order,
  };
}

// ============================================================================
// Export Types
// ============================================================================

export type ImportTask = z.infer<typeof importTaskSchema>;
export type JsonImportData = z.infer<typeof jsonImportSchema>;
export type TodoistTask = z.infer<typeof todoistTaskSchema>;
export type TodoistImportData = z.infer<typeof todoistImportSchema>;
export type ImportOptions = z.infer<typeof importOptionsSchema>;
export type ImportMode = z.infer<typeof importModeSchema>;
export type ImportSource = z.infer<typeof importSourceSchema>;
export type ImportValidationError = z.infer<typeof importValidationErrorSchema>;
export type ImportValidationResult = z.infer<typeof importValidationResultSchema>;
export type ImportNote = z.infer<typeof importNoteSchema>;
export type ImportSubtask = z.infer<typeof importSubtaskSchema>;

// Re-export constants for external use
export { TASK_STATUSES, TASK_PRIORITIES };
