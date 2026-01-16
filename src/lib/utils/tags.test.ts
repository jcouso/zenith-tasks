// src/lib/utils/tags.test.ts

import { describe, it, expect } from 'vitest';
import {
  normalizeTag,
  validateTag,
  isDuplicateTag,
  parsePastedTags,
  filterSuggestions,
  MAX_TAG_LENGTH,
  MAX_TAGS_PER_TASK,
  TAG_REGEX,
} from './tags';

describe('tag utilities', () => {
  describe('constants', () => {
    it('MAX_TAG_LENGTH is 30', () => {
      expect(MAX_TAG_LENGTH).toBe(30);
    });

    it('MAX_TAGS_PER_TASK is 10', () => {
      expect(MAX_TAGS_PER_TASK).toBe(10);
    });

    it('TAG_REGEX matches valid tags', () => {
      expect(TAG_REGEX.test('valid')).toBe(true);
      expect(TAG_REGEX.test('valid-tag')).toBe(true);
      expect(TAG_REGEX.test('valid_tag')).toBe(true);
      expect(TAG_REGEX.test('valid123')).toBe(true);
      expect(TAG_REGEX.test('UPPERCASE')).toBe(true);
    });

    it('TAG_REGEX rejects invalid tags', () => {
      expect(TAG_REGEX.test('invalid tag')).toBe(false);
      expect(TAG_REGEX.test('invalid!')).toBe(false);
      expect(TAG_REGEX.test('invalid@tag')).toBe(false);
      expect(TAG_REGEX.test('#hashtag')).toBe(false);
      expect(TAG_REGEX.test('')).toBe(false);
    });
  });

  describe('normalizeTag', () => {
    it('trims whitespace', () => {
      expect(normalizeTag('  work  ')).toBe('work');
      expect(normalizeTag('\twork\n')).toBe('work');
    });

    it('converts to lowercase', () => {
      expect(normalizeTag('WORK')).toBe('work');
      expect(normalizeTag('WoRk')).toBe('work');
    });

    it('handles combined cases', () => {
      expect(normalizeTag('  WORK  ')).toBe('work');
    });

    it('preserves hyphens and underscores', () => {
      expect(normalizeTag('my-tag_name')).toBe('my-tag_name');
    });
  });

  describe('validateTag', () => {
    it('accepts valid tags', () => {
      expect(validateTag('work')).toEqual({ valid: true });
      expect(validateTag('my-tag')).toEqual({ valid: true });
      expect(validateTag('tag_123')).toEqual({ valid: true });
    });

    it('rejects empty tags', () => {
      const result = validateTag('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Tag cannot be empty');
    });

    it('rejects whitespace-only tags', () => {
      const result = validateTag('   ');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Tag cannot be empty');
    });

    it('rejects tags exceeding max length', () => {
      const longTag = 'a'.repeat(MAX_TAG_LENGTH + 1);
      const result = validateTag(longTag);
      expect(result.valid).toBe(false);
      expect(result.error).toBe(`Max ${String(MAX_TAG_LENGTH)} characters`);
    });

    it('accepts tags at exactly max length', () => {
      const maxTag = 'a'.repeat(MAX_TAG_LENGTH);
      expect(validateTag(maxTag)).toEqual({ valid: true });
    });

    it('rejects tags with spaces', () => {
      const result = validateTag('invalid tag');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only letters, numbers, hyphens, underscores');
    });

    it('rejects tags with special characters', () => {
      const invalidTags = ['tag!', 'tag@work', '#hashtag', 'tag$', 'tag%'];
      for (const tag of invalidTags) {
        const result = validateTag(tag);
        expect(result.valid).toBe(false);
      }
    });

    it('normalizes input before validation', () => {
      // Uppercase with spaces should be normalized and validated
      expect(validateTag('  WORK  ')).toEqual({ valid: true });
    });
  });

  describe('isDuplicateTag', () => {
    it('detects exact duplicates', () => {
      expect(isDuplicateTag('work', ['work', 'urgent'])).toBe(true);
    });

    it('detects case-insensitive duplicates', () => {
      expect(isDuplicateTag('WORK', ['work', 'urgent'])).toBe(true);
      expect(isDuplicateTag('work', ['WORK', 'urgent'])).toBe(true);
    });

    it('returns false for non-duplicates', () => {
      expect(isDuplicateTag('new', ['work', 'urgent'])).toBe(false);
    });

    it('handles empty existing tags array', () => {
      expect(isDuplicateTag('work', [])).toBe(false);
    });

    it('normalizes input tag before comparison', () => {
      expect(isDuplicateTag('  WORK  ', ['work'])).toBe(true);
    });
  });

  describe('parsePastedTags', () => {
    it('splits by comma', () => {
      expect(parsePastedTags('tag1, tag2, tag3')).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('splits by semicolon', () => {
      expect(parsePastedTags('tag1; tag2; tag3')).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('splits by newline', () => {
      expect(parsePastedTags('tag1\ntag2\ntag3')).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('handles mixed delimiters', () => {
      expect(parsePastedTags('tag1, tag2; tag3\ntag4')).toEqual(['tag1', 'tag2', 'tag3', 'tag4']);
    });

    it('filters out invalid tags', () => {
      expect(parsePastedTags('valid, invalid tag, another-valid')).toEqual([
        'valid',
        'another-valid',
      ]);
    });

    it('normalizes all tags', () => {
      expect(parsePastedTags('TAG1, Tag2, TAG3')).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('handles empty input', () => {
      expect(parsePastedTags('')).toEqual([]);
    });

    it('filters out empty segments', () => {
      expect(parsePastedTags('tag1,, tag2,,')).toEqual(['tag1', 'tag2']);
    });
  });

  describe('filterSuggestions', () => {
    const suggestions = ['work', 'workout', 'world', 'urgent', 'bug'];

    it('filters by query (case-insensitive)', () => {
      expect(filterSuggestions('wo', suggestions, [])).toEqual(['work', 'workout', 'world']);
      expect(filterSuggestions('WO', suggestions, [])).toEqual(['work', 'workout', 'world']);
    });

    it('excludes already selected tags', () => {
      expect(filterSuggestions('wo', suggestions, ['work'])).toEqual(['workout', 'world']);
    });

    it('respects limit parameter', () => {
      expect(filterSuggestions('', suggestions, [], 2)).toHaveLength(2);
    });

    it('defaults to limit of 10', () => {
      const manySuggestions = Array.from({ length: 20 }, (_, i) => `tag${String(i)}`);
      expect(filterSuggestions('', manySuggestions, [])).toHaveLength(10);
    });

    it('handles empty query', () => {
      expect(filterSuggestions('', suggestions, [])).toEqual(suggestions);
    });

    it('handles empty suggestions', () => {
      expect(filterSuggestions('wo', [], [])).toEqual([]);
    });

    it('is case-insensitive for existing tags exclusion', () => {
      expect(filterSuggestions('wo', suggestions, ['WORK'])).toEqual(['workout', 'world']);
    });
  });
});
