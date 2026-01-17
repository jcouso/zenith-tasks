// src/utils/projectUtils.ts

/**
 * Project normalization utilities for consistent grouping and filtering.
 *
 * Key design decisions:
 * - UNASSIGNED_PROJECT_KEY is a sentinel value used internally for tasks without a project
 * - This prevents collision with a real project named "No Project"
 * - normalizeProjectKey is used everywhere for consistent grouping/filtering
 * - getProjectDisplayLabel returns the user-facing display text
 */

/**
 * Sentinel key for tasks without a project.
 * Used internally for grouping and filtering to prevent collision
 * with a real project that might be named "No Project".
 */
export const UNASSIGNED_PROJECT_KEY = '__UNASSIGNED__';

/**
 * Display label for the unassigned project group.
 */
export const UNASSIGNED_DISPLAY_LABEL = 'No Project';

/**
 * Normalizes a project value to a consistent key for grouping and filtering.
 *
 * - null, undefined, empty string, or whitespace-only -> UNASSIGNED_PROJECT_KEY
 * - Otherwise -> trimmed lowercase string
 *
 * @param project - The project value from a task
 * @returns Normalized project key
 */
export function normalizeProjectKey(project: string | null | undefined): string {
  if (!project?.trim()) {
    return UNASSIGNED_PROJECT_KEY;
  }
  return project.trim().toLowerCase();
}

/**
 * Gets the display label for a project.
 *
 * - null, undefined, empty string, or whitespace-only -> "No Project"
 * - Otherwise -> trimmed original string (preserves case)
 *
 * @param project - The project value from a task
 * @returns Display label for the project
 */
export function getProjectDisplayLabel(project: string | null | undefined): string {
  if (!project?.trim()) {
    return UNASSIGNED_DISPLAY_LABEL;
  }
  return project.trim();
}

/**
 * Compares two project keys for sorting.
 *
 * - UNASSIGNED_PROJECT_KEY always sorts last
 * - Other keys are compared using locale-aware string comparison
 *
 * @param a - First project key
 * @param b - Second project key
 * @returns Negative if a < b, positive if a > b, zero if equal
 */
export function compareProjectKeys(a: string, b: string): number {
  // Unassigned always goes last
  if (a === UNASSIGNED_PROJECT_KEY && b === UNASSIGNED_PROJECT_KEY) {
    return 0;
  }
  if (a === UNASSIGNED_PROJECT_KEY) {
    return 1;
  }
  if (b === UNASSIGNED_PROJECT_KEY) {
    return -1;
  }

  // Locale-aware, case-insensitive comparison
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

/**
 * Checks if a project key represents the unassigned group.
 *
 * @param key - Project key to check
 * @returns True if the key is the unassigned sentinel
 */
export function isUnassignedProject(key: string): boolean {
  return key === UNASSIGNED_PROJECT_KEY;
}
