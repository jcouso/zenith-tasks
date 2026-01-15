// src/lib/validation/__tests__/helpers.test.ts

import { describe, it, expect } from 'vitest';
import {
  uuidSchema,
  isoDateSchema,
  isoTimestampSchema,
  timeSchema,
  nonEmptyString,
  tagSchema,
  projectNameSchema,
  nonNegativeIntegerSchema,
  positiveIntegerSchema,
  formatZodErrors,
  safeValidate,
} from '../helpers';
import { z } from 'zod';

describe('uuidSchema', () => {
  it('accepts valid v4 UUIDs', () => {
    const validUUIDs = [
      '550e8400-e29b-41d4-a716-446655440000',
      'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      '6ba7b810-9dad-4d00-80b4-00c04fd430c8',
      'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    ];

    for (const uuid of validUUIDs) {
      expect(uuidSchema.safeParse(uuid).success).toBe(true);
    }
  });

  it('rejects invalid UUIDs', () => {
    const invalidUUIDs = [
      'not-a-uuid',
      '550e8400e29b41d4a716446655440000', // Missing hyphens
      '550e8400-e29b-41d4-a716-44665544000', // Too short
      '550e8400-e29b-41d4-a716-4466554400000', // Too long
      '550e8400-e29b-41d4-a716', // Incomplete
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx', // Not hex
      '550e8400_e29b_41d4_a716_446655440000', // Wrong separators
    ];

    for (const uuid of invalidUUIDs) {
      expect(uuidSchema.safeParse(uuid).success).toBe(false);
    }
  });

  it('rejects v1 UUIDs', () => {
    // UUID v1 has version 1 at position 14
    expect(uuidSchema.safeParse('550e8400-e29b-11d4-a716-446655440000').success).toBe(false);
  });

  it('rejects empty strings', () => {
    expect(uuidSchema.safeParse('').success).toBe(false);
  });

  it('rejects uppercase characters', () => {
    expect(uuidSchema.safeParse('550E8400-E29B-41D4-A716-446655440000').success).toBe(false);
  });
});

describe('isoDateSchema', () => {
  it('accepts YYYY-MM-DD format', () => {
    const validDates = ['2024-01-15', '2024-12-31', '2023-06-01', '2025-02-28'];

    for (const date of validDates) {
      expect(isoDateSchema.safeParse(date).success).toBe(true);
    }
  });

  it('rejects invalid month values', () => {
    expect(isoDateSchema.safeParse('2024-13-45').success).toBe(false);
    expect(isoDateSchema.safeParse('2024-00-15').success).toBe(false);
  });

  it('rejects US format (MM-DD-YYYY)', () => {
    expect(isoDateSchema.safeParse('01-15-2024').success).toBe(false);
  });

  it('rejects slash-separated format', () => {
    expect(isoDateSchema.safeParse('2024/01/15').success).toBe(false);
  });

  it('rejects European format (DD-MM-YYYY)', () => {
    expect(isoDateSchema.safeParse('15-01-2024').success).toBe(false);
  });

  it('rejects dates with time components', () => {
    expect(isoDateSchema.safeParse('2024-01-15T10:00:00Z').success).toBe(false);
    expect(isoDateSchema.safeParse('2024-01-15T10:00:00').success).toBe(false);
  });

  it('rejects invalid day values', () => {
    expect(isoDateSchema.safeParse('2024-01-32').success).toBe(false);
    expect(isoDateSchema.safeParse('2024-01-00').success).toBe(false);
  });
});

describe('isoTimestampSchema', () => {
  it('accepts valid ISO timestamps with Z timezone', () => {
    const validTimestamps = [
      '2024-01-15T10:30:00Z',
      '2024-01-15T10:30:00.000Z',
      '2024-01-15T10:30:00.123Z',
      '2024-12-31T23:59:59Z',
    ];

    for (const timestamp of validTimestamps) {
      expect(isoTimestampSchema.safeParse(timestamp).success).toBe(true);
    }
  });

  it('accepts valid ISO timestamps with offset timezone', () => {
    const validTimestamps = [
      '2024-01-15T10:30:00+05:30',
      '2024-01-15T10:30:00-08:00',
      '2024-01-15T10:30:00+00:00',
    ];

    for (const timestamp of validTimestamps) {
      expect(isoTimestampSchema.safeParse(timestamp).success).toBe(true);
    }
  });

  it('rejects timestamps without timezone', () => {
    expect(isoTimestampSchema.safeParse('2024-01-15T10:30:00').success).toBe(false);
  });

  it('rejects date-only strings', () => {
    expect(isoTimestampSchema.safeParse('2024-01-15').success).toBe(false);
  });
});

describe('timeSchema', () => {
  it('accepts valid HH:mm format', () => {
    const validTimes = ['09:30', '23:59', '00:00', '12:00', '18:45'];

    for (const time of validTimes) {
      expect(timeSchema.safeParse(time).success).toBe(true);
    }
  });

  it('rejects invalid hours', () => {
    expect(timeSchema.safeParse('25:00').success).toBe(false);
    expect(timeSchema.safeParse('24:00').success).toBe(false);
  });

  it('rejects non-zero-padded hours', () => {
    expect(timeSchema.safeParse('9:30').success).toBe(false);
  });

  it('rejects invalid minutes', () => {
    expect(timeSchema.safeParse('09:60').success).toBe(false);
    expect(timeSchema.safeParse('09:99').success).toBe(false);
  });

  it('rejects invalid formats', () => {
    expect(timeSchema.safeParse('9:30 AM').success).toBe(false);
    expect(timeSchema.safeParse('09-30').success).toBe(false);
    expect(timeSchema.safeParse('0930').success).toBe(false);
  });
});

describe('nonEmptyString', () => {
  it('accepts valid strings meeting length requirements', () => {
    const schema = nonEmptyString(1, 10, 'Field');
    expect(schema.safeParse('hello').success).toBe(true);
    expect(schema.safeParse('a').success).toBe(true);
    expect(schema.safeParse('1234567890').success).toBe(true);
  });

  it('trims whitespace before validation', () => {
    const schema = nonEmptyString(1, 10, 'Field');
    const result = schema.safeParse('  hello  ');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('hello');
    }
  });

  it('rejects empty strings after trimming', () => {
    const schema = nonEmptyString(1, 10, 'Field');
    expect(schema.safeParse('').success).toBe(false);
    expect(schema.safeParse('   ').success).toBe(false);
  });

  it('rejects strings exceeding max length', () => {
    const schema = nonEmptyString(1, 10, 'Field');
    expect(schema.safeParse('12345678901').success).toBe(false);
  });

  it('provides custom error messages', () => {
    const schema = nonEmptyString(1, 10, 'Username');
    const result = schema.safeParse('');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('Username is required');
    }
  });
});

describe('tagSchema', () => {
  it('accepts alphanumeric characters', () => {
    expect(tagSchema.safeParse('work').success).toBe(true);
    expect(tagSchema.safeParse('Task123').success).toBe(true);
    expect(tagSchema.safeParse('ABC').success).toBe(true);
  });

  it('accepts hyphens and underscores', () => {
    expect(tagSchema.safeParse('my-tag').success).toBe(true);
    expect(tagSchema.safeParse('my_tag').success).toBe(true);
    expect(tagSchema.safeParse('my-tag_123').success).toBe(true);
  });

  it('rejects internal spaces', () => {
    // Internal spaces are invalid
    expect(tagSchema.safeParse('my tag').success).toBe(false);
    // Note: leading/trailing spaces are trimmed, so 'work ' becomes 'work' which is valid
    // See 'trims whitespace' test for this behavior
  });

  it('rejects special characters', () => {
    expect(tagSchema.safeParse('@work').success).toBe(false);
    expect(tagSchema.safeParse('#urgent').success).toBe(false);
    expect(tagSchema.safeParse('task!').success).toBe(false);
    expect(tagSchema.safeParse('important$').success).toBe(false);
  });

  it('rejects tags exceeding 30 characters', () => {
    const longTag = 'a'.repeat(31);
    expect(tagSchema.safeParse(longTag).success).toBe(false);
  });

  it('accepts tags up to 30 characters', () => {
    const maxTag = 'a'.repeat(30);
    expect(tagSchema.safeParse(maxTag).success).toBe(true);
  });

  it('trims whitespace', () => {
    const result = tagSchema.safeParse('  work  ');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('work');
    }
  });
});

describe('projectNameSchema', () => {
  it('accepts valid project names', () => {
    expect(projectNameSchema.safeParse('backend').success).toBe(true);
    expect(projectNameSchema.safeParse('frontend-v2').success).toBe(true);
    expect(projectNameSchema.safeParse('project_123').success).toBe(true);
  });

  it('rejects invalid project names', () => {
    expect(projectNameSchema.safeParse('@project').success).toBe(false);
    expect(projectNameSchema.safeParse('my project').success).toBe(false);
  });

  it('rejects names exceeding 30 characters', () => {
    const longName = 'p'.repeat(31);
    expect(projectNameSchema.safeParse(longName).success).toBe(false);
  });
});

describe('nonNegativeIntegerSchema', () => {
  it('accepts zero and positive integers', () => {
    expect(nonNegativeIntegerSchema.safeParse(0).success).toBe(true);
    expect(nonNegativeIntegerSchema.safeParse(1).success).toBe(true);
    expect(nonNegativeIntegerSchema.safeParse(100).success).toBe(true);
  });

  it('rejects negative numbers', () => {
    expect(nonNegativeIntegerSchema.safeParse(-1).success).toBe(false);
  });

  it('rejects floating point numbers', () => {
    expect(nonNegativeIntegerSchema.safeParse(1.5).success).toBe(false);
  });
});

describe('positiveIntegerSchema', () => {
  it('accepts positive integers', () => {
    expect(positiveIntegerSchema.safeParse(1).success).toBe(true);
    expect(positiveIntegerSchema.safeParse(100).success).toBe(true);
  });

  it('rejects zero', () => {
    expect(positiveIntegerSchema.safeParse(0).success).toBe(false);
  });

  it('rejects negative numbers', () => {
    expect(positiveIntegerSchema.safeParse(-1).success).toBe(false);
  });
});

describe('formatZodErrors', () => {
  it('converts Zod errors to ValidationError format', () => {
    const schema = z.object({
      name: z.string().min(1, { message: 'Name is required' }),
      age: z.number().positive({ message: 'Age must be positive' }),
    });

    const result = schema.safeParse({ name: '', age: -5 });
    expect(result.success).toBe(false);

    if (!result.success) {
      const errors = formatZodErrors(result.error);
      expect(errors).toHaveLength(2);
      expect(errors[0]).toMatchObject({
        path: ['name'],
        message: 'Name is required',
      });
      expect(errors[1]).toMatchObject({
        path: ['age'],
        message: 'Age must be positive',
      });
    }
  });

  it('handles nested paths', () => {
    const schema = z.object({
      user: z.object({
        email: z.email({ message: 'Invalid email' }),
      }),
    });

    const result = schema.safeParse({ user: { email: 'invalid' } });
    expect(result.success).toBe(false);

    if (!result.success) {
      const errors = formatZodErrors(result.error);
      expect(errors[0]!.path).toEqual(['user', 'email']);
    }
  });
});

describe('safeValidate', () => {
  it('returns success with data for valid input', () => {
    const schema = z.string().min(1);
    const result = safeValidate(schema, 'hello');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('hello');
    }
  });

  it('returns errors for invalid input', () => {
    const schema = z.string().min(1, { message: 'Required' });
    const result = safeValidate(schema, '');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]!.message).toBe('Required');
    }
  });
});
