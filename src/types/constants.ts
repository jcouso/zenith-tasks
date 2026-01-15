// src/types/constants.ts
import type { SortConfig } from './views';

/** Validation constraints from spec */
export const TASK_CONSTRAINTS = {
  TITLE_MIN_LENGTH: 1,
  TITLE_MAX_LENGTH: 200,
  DESCRIPTION_MAX_LENGTH: 5000,
  MAX_TAGS_PER_TASK: 10,
  TAG_MAX_LENGTH: 30,
  MAX_SUBTASKS: 20,
  SUBTASK_TITLE_MAX_LENGTH: 100,
  MAX_ATTACHMENT_SIZE_BYTES: 5 * 1024 * 1024,
} as const;

/** Priority display order (P1 = highest). Uses 'as const' to infer types. */
export const PRIORITY_ORDER = {
  p1: 1,
  p2: 2,
  p3: 3,
  p4: 4,
} as const;

/** Default view sort configuration */
export const DEFAULT_SORT: SortConfig = {
  field: 'order',
  direction: 'asc',
};
