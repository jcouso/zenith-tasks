// src/lib/validation/subtaskSchema.ts

import { z } from 'zod';
import type { Subtask, CreateSubtaskInput } from '@/types';
import { TASK_CONSTRAINTS } from '@/types';
import { uuidSchema, nonEmptyString, nonNegativeIntegerSchema } from './helpers';

/**
 * Schema for a complete subtask (including id).
 * Used for validating subtasks retrieved from storage.
 */
export const subtaskSchema = z.object({
  id: uuidSchema,
  title: nonEmptyString(1, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH, 'Subtask title'),
  completed: z.boolean(),
  order: nonNegativeIntegerSchema,
});

/**
 * Schema for creating a new subtask (without id).
 * Id is auto-generated when creating subtasks.
 */
export const subtaskInputSchema = z.object({
  title: nonEmptyString(1, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH, 'Subtask title'),
  completed: z.boolean(),
  order: nonNegativeIntegerSchema,
});

/**
 * Schema for updating an existing subtask.
 * All fields are optional except the update is applied to an existing subtask.
 */
export const subtaskUpdateSchema = z.object({
  title: nonEmptyString(1, TASK_CONSTRAINTS.SUBTASK_TITLE_MAX_LENGTH, 'Subtask title').optional(),
  completed: z.boolean().optional(),
  order: nonNegativeIntegerSchema.optional(),
});

/**
 * Schema for an array of subtasks with max 20 items.
 */
export const subtasksArraySchema = z.array(subtaskSchema).max(TASK_CONSTRAINTS.MAX_SUBTASKS, {
  message: `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_SUBTASKS)} subtasks`,
});

/**
 * Schema for an array of subtask inputs with max 20 items.
 */
export const subtaskInputsArraySchema = z
  .array(subtaskInputSchema)
  .max(TASK_CONSTRAINTS.MAX_SUBTASKS, {
    message: `Cannot have more than ${String(TASK_CONSTRAINTS.MAX_SUBTASKS)} subtasks`,
  });

// Compile-time type alignment checks
// These ensure schemas stay in sync with TypeScript types
const _subtaskTypeCheck: Subtask = {} as z.infer<typeof subtaskSchema>;
const _subtaskInputTypeCheck: CreateSubtaskInput = {} as z.infer<typeof subtaskInputSchema>;

// Export inferred types for convenience
export type SubtaskInput = z.infer<typeof subtaskInputSchema>;
export type SubtaskUpdate = z.infer<typeof subtaskUpdateSchema>;
