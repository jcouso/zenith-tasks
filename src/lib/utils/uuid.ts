// src/lib/utils/uuid.ts

/**
 * UUID v4 branded type for compile-time safety.
 * Use this type for task IDs, subtask IDs, and other unique identifiers.
 */
export type UUID = string & { readonly __brand: 'UUID' };

/**
 * UUID v4 regex pattern.
 * Validates:
 * - 8-4-4-4-12 format
 * - Version 4 (position 14 must be '4')
 * - Variant bits (position 19 must be 8, 9, a, or b)
 */
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Generates a new UUID v4 using crypto.randomUUID().
 *
 * Uses the native Web Crypto API available in all modern browsers
 * (Chrome, Firefox, Safari, Edge).
 *
 * @returns A unique UUID v4 string branded with the UUID type
 *
 * @example
 * ```typescript
 * const taskId = generateUUID();
 * // Returns: "550e8400-e29b-41d4-a716-446655440000" (example)
 * ```
 */
export function generateUUID(): UUID {
  return crypto.randomUUID() as UUID;
}

/**
 * Validates if a string is a valid UUID v4 format.
 *
 * Checks:
 * - Correct 8-4-4-4-12 hex format
 * - Version 4 identifier (character at position 14 is '4')
 * - Valid variant bits (character at position 19 is 8, 9, a, or b)
 *
 * @param value - String to validate
 * @returns Type predicate indicating if value is a valid UUID v4
 *
 * @example
 * ```typescript
 * if (isValidUUID(someString)) {
 *   // someString is now typed as UUID
 *   saveTask({ id: someString });
 * }
 * ```
 */
export function isValidUUID(value: string): value is UUID {
  return UUID_V4_REGEX.test(value);
}

/**
 * Parses and validates a string as UUID, returning null if invalid.
 *
 * Use this for external UUIDs from:
 * - IndexedDB reads
 * - JSON imports
 * - URL parameters
 * - API responses
 *
 * @param value - String to parse
 * @returns UUID if valid, null otherwise
 *
 * @example
 * ```typescript
 * const id = parseUUID(params.taskId);
 * if (id === null) {
 *   throw new Error('Invalid task ID');
 * }
 * // id is now typed as UUID
 * ```
 */
export function parseUUID(value: string): UUID | null {
  if (isValidUUID(value)) {
    return value;
  }
  return null;
}
