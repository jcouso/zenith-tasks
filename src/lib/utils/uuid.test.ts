// src/lib/utils/uuid.test.ts

import { describe, it, expect } from 'vitest';
import { generateUUID, isValidUUID, parseUUID, type UUID } from './uuid';

/**
 * UUID v4 regex pattern for validation tests.
 * Format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
 * Where y is 8, 9, a, or b (variant bits)
 */
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generateUUID', () => {
  it('returns valid UUID v4 format', () => {
    const uuid = generateUUID();

    expect(uuid).toMatch(UUID_V4_REGEX);
  });

  it('returns unique values', () => {
    const uuids = new Set<string>();
    const count = 1000;

    for (let i = 0; i < count; i++) {
      uuids.add(generateUUID());
    }

    expect(uuids.size).toBe(count);
  });

  it('returns unique values in tight loop', () => {
    // Test that consecutive calls produce unique values
    const uuid1 = generateUUID();
    const uuid2 = generateUUID();
    const uuid3 = generateUUID();

    expect(uuid1).not.toBe(uuid2);
    expect(uuid2).not.toBe(uuid3);
    expect(uuid1).not.toBe(uuid3);
  });

  it('returns lowercase characters', () => {
    // Generate multiple UUIDs to ensure consistent lowercase
    for (let i = 0; i < 100; i++) {
      const uuid = generateUUID();

      // Check that the UUID equals its lowercase version
      expect(uuid).toBe(uuid.toLowerCase());
      // Verify no uppercase letters exist
      expect(uuid).not.toMatch(/[A-F]/);
    }
  });
});

describe('isValidUUID', () => {
  it('returns true for valid UUID v4', () => {
    const validUUIDs = [
      '550e8400-e29b-41d4-a716-446655440000',
      'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      '6ba7b810-9dad-4d00-80b4-00c04fd430c8',
      'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    ];

    for (const uuid of validUUIDs) {
      expect(isValidUUID(uuid)).toBe(true);
    }
  });

  it('returns true for generated UUIDs', () => {
    for (let i = 0; i < 100; i++) {
      const uuid = generateUUID();
      expect(isValidUUID(uuid)).toBe(true);
    }
  });

  it('returns false for invalid formats', () => {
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
      expect(isValidUUID(uuid)).toBe(false);
    }
  });

  it('returns false for empty string', () => {
    expect(isValidUUID('')).toBe(false);
  });

  it('returns false for wrong version number', () => {
    // UUID v1 format (version 1 at position 14)
    expect(isValidUUID('550e8400-e29b-11d4-a716-446655440000')).toBe(false);
    // UUID v3 format
    expect(isValidUUID('550e8400-e29b-31d4-a716-446655440000')).toBe(false);
    // UUID v5 format
    expect(isValidUUID('550e8400-e29b-51d4-a716-446655440000')).toBe(false);
  });

  it('returns false for invalid variant bits', () => {
    // Position 19 must be 8, 9, a, or b
    // These have invalid variant bits (0-7, c-f)
    const invalidVariants = [
      '550e8400-e29b-41d4-0716-446655440000', // variant 0
      '550e8400-e29b-41d4-1716-446655440000', // variant 1
      '550e8400-e29b-41d4-2716-446655440000', // variant 2
      '550e8400-e29b-41d4-3716-446655440000', // variant 3
      '550e8400-e29b-41d4-4716-446655440000', // variant 4
      '550e8400-e29b-41d4-5716-446655440000', // variant 5
      '550e8400-e29b-41d4-6716-446655440000', // variant 6
      '550e8400-e29b-41d4-7716-446655440000', // variant 7
      '550e8400-e29b-41d4-c716-446655440000', // variant c
      '550e8400-e29b-41d4-d716-446655440000', // variant d
      '550e8400-e29b-41d4-e716-446655440000', // variant e
      '550e8400-e29b-41d4-f716-446655440000', // variant f
    ];

    for (const uuid of invalidVariants) {
      expect(isValidUUID(uuid)).toBe(false);
    }
  });

  it('returns false for uppercase characters', () => {
    // Valid format but uppercase
    expect(isValidUUID('550E8400-E29B-41D4-A716-446655440000')).toBe(false);
  });
});

describe('parseUUID', () => {
  it('returns UUID for valid input', () => {
    const validUUID = '550e8400-e29b-41d4-a716-446655440000';
    const result = parseUUID(validUUID);

    expect(result).toBe(validUUID);
    // Type assertion check - result should be usable as UUID
    if (result !== null) {
      const typed: UUID = result;
      expect(typed).toBe(validUUID);
    }
  });

  it('returns null for invalid input', () => {
    expect(parseUUID('not-a-uuid')).toBe(null);
    expect(parseUUID('550e8400-e29b-11d4-a716-446655440000')).toBe(null); // v1
    expect(parseUUID('INVALID')).toBe(null);
  });

  it('returns null for empty string', () => {
    expect(parseUUID('')).toBe(null);
  });

  it('works with generated UUIDs', () => {
    const generated = generateUUID();
    const parsed = parseUUID(generated);

    expect(parsed).toBe(generated);
  });
});
