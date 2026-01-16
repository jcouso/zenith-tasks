import { z } from 'zod';

/**
 * Validation schema for task title.
 * - Trims whitespace
 * - Requires at least 1 character
 * - Maximum 200 characters
 */
export const taskTitleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(200, 'Title must be 200 characters or less');

/** Type inferred from taskTitleSchema */
export type TaskTitleInput = z.infer<typeof taskTitleSchema>;
