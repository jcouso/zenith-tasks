// src/lib/validation/helpers.ts

import { z } from 'zod';

/**
 * IMPORTANT: String Trimming Behavior
 *
 * All user input schemas in this validation library use Zod's `.trim()` transform
 * to normalize whitespace. This means:
 *
 * 1. Leading and trailing whitespace is automatically removed from string inputs
 * 2. The trimmed value is used for both validation (e.g., minLength) and the output
 * 3. " hello " becomes "hello" after validation
 *
 * This applies to: nonEmptyString, tagSchema, projectNameSchema, and all schemas
 * that use these helpers.
 */

/**
 * Validation error type for consistent error handling across the application.
 */
export interface ValidationError {
  path: (string | number)[];
  message: string;
  code: string;
}

/**
 * Converts Zod errors to our ValidationError format.
 */
export function formatZodErrors(error: z.ZodError): ValidationError[] {
  return error.issues.map((issue) => ({
    path: issue.path.filter(
      (p): p is string | number => typeof p === 'string' || typeof p === 'number'
    ),
    message: issue.message,
    code: issue.code,
  }));
}

/**
 * UUID v4 regex pattern.
 * Validates:
 * - 8-4-4-4-12 format
 * - Version 4 (position 14 must be '4')
 * - Variant bits (position 19 must be 8, 9, a, or b)
 */
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/**
 * Schema for UUID v4 validation.
 * Accepts lowercase hex characters only.
 */
export const uuidSchema = z.string().regex(UUID_V4_REGEX, { message: 'Must be a valid UUID v4' });

/**
 * ISO date regex pattern.
 * Validates: YYYY-MM-DD format only
 * - Year: 4 digits
 * - Month: 01-12
 * - Day: 01-31 (basic validation, doesn't check month-specific limits)
 */
const ISO_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/**
 * Schema for ISO date strings (YYYY-MM-DD only).
 * Rejects:
 * - Slash-separated dates (2024/01/15)
 * - European format (15-01-2024)
 * - Dates with time components (2024-01-15T10:00:00Z)
 * - Invalid month/day values
 */
export const isoDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, {
    message: 'Must be a valid date in YYYY-MM-DD format',
  })
  .refine(
    (value) => {
      // Additional validation: ensure it's a valid date
      const date = new Date(value);
      return !isNaN(date.getTime());
    },
    { message: 'Must be a valid calendar date' }
  );

/**
 * ISO timestamp regex pattern.
 * Validates full ISO 8601 timestamps with timezone.
 * Examples:
 * - 2024-01-15T10:30:00Z
 * - 2024-01-15T10:30:00.000Z
 * - 2024-01-15T10:30:00+05:30
 */
const ISO_TIMESTAMP_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Schema for full ISO timestamps with timezone.
 * Used for system-generated fields like createdAt, updatedAt.
 */
export const isoTimestampSchema = z
  .string()
  .regex(ISO_TIMESTAMP_REGEX, {
    message: 'Must be a valid ISO timestamp with timezone',
  })
  .refine(
    (value) => {
      const date = new Date(value);
      return !isNaN(date.getTime());
    },
    { message: 'Must be a valid timestamp' }
  );

/**
 * Time regex pattern for HH:mm format (24-hour, zero-padded).
 * Validates:
 * - Hours: 00-23
 * - Minutes: 00-59
 * - Colon separator
 */
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Schema for time in HH:mm format (24-hour clock).
 * Requires zero-padding: "09:30" is valid, "9:30" is not.
 */
export const timeSchema = z.string().regex(TIME_REGEX, {
  message: 'Must be a valid time in HH:mm format (24-hour, zero-padded)',
});

/**
 * Creates a non-empty string schema with trimming and length bounds.
 * The string is trimmed before length validation.
 *
 * @param minLength - Minimum length after trimming (default: 1)
 * @param maxLength - Maximum length after trimming (default: unlimited)
 * @param fieldName - Name of the field for error messages
 */
export function nonEmptyString(
  minLength = 1,
  maxLength?: number,
  fieldName = 'Field'
): z.ZodString {
  let schema = z.string().trim();

  schema = schema.min(minLength, {
    message:
      minLength === 1
        ? `${fieldName} is required`
        : `${fieldName} must be at least ${String(minLength)} characters`,
  });

  if (maxLength !== undefined) {
    schema = schema.max(maxLength, {
      message: `${fieldName} must be at most ${String(maxLength)} characters`,
    });
  }

  return schema;
}

/**
 * Tag validation regex.
 * Allows: alphanumeric characters, hyphens, underscores
 * Disallows: spaces, special characters (@, #, !, etc.)
 */
const TAG_REGEX = /^[a-zA-Z0-9_-]+$/;

/**
 * Schema for tag validation.
 * - Alphanumeric, hyphens, underscores only
 * - Max 30 characters (after trim)
 * - Auto-trims whitespace
 */
export const tagSchema = z
  .string()
  .trim()
  .min(1, { message: 'Tag cannot be empty' })
  .max(30, { message: 'Tag must be at most 30 characters' })
  .regex(TAG_REGEX, {
    message: 'Tag can only contain letters, numbers, hyphens, and underscores',
  });

/**
 * Schema for project name validation.
 * Same constraints as tags: alphanumeric, hyphens, underscores, max 30 chars.
 */
export const projectNameSchema = z
  .string()
  .trim()
  .min(1, { message: 'Project name cannot be empty' })
  .max(30, { message: 'Project name must be at most 30 characters' })
  .regex(TAG_REGEX, {
    message: 'Project name can only contain letters, numbers, hyphens, and underscores',
  });

/**
 * Schema for non-negative integers (used for order fields).
 */
export const nonNegativeIntegerSchema = z
  .number()
  .int({ message: 'Must be an integer' })
  .nonnegative({ message: 'Must be non-negative' });

/**
 * Schema for positive integers (used for intervals).
 */
export const positiveIntegerSchema = z
  .number()
  .int({ message: 'Must be an integer' })
  .positive({ message: 'Must be a positive number' });

/**
 * Safely parses a value with a schema, returning a result object.
 */
export function safeValidate<T>(
  schema: z.ZodType<T>,
  value: unknown
): { success: true; data: T } | { success: false; errors: ValidationError[] } {
  const result = schema.safeParse(value);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return { success: false, errors: formatZodErrors(result.error) };
}
