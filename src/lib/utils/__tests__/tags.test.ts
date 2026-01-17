// src/lib/utils/__tests__/tags.test.ts

import { describe, it, expect } from 'vitest';
import {
  normalizeTag,
  validateTag,
  isDuplicateTag,
  parsePastedTags,
  filterSuggestions,
  tagsEqual,
  deduplicateTags,
  canonicalizeTagForStorage,
  MAX_TAG_LENGTH,
} from '../tags';

describe('tags utilities', () => {
  describe('normalizeTag', () => {
    it('trims whitespace', () => {
      expect(normalizeTag('  work  ')).toBe('work');
    });

    it('converts to lowercase', () => {
      expect(normalizeTag('WORK')).toBe('work');
    });

    it('handles mixed case with whitespace', () => {
      expect(normalizeTag('  Work  ')).toBe('work');
    });

    it('returns empty string for whitespace-only input', () => {
      expect(normalizeTag('   ')).toBe('');
    });
  });

  describe('validateTag', () => {
    it('accepts valid alphanumeric tag', () => {
      expect(validateTag('work123')).toEqual({ valid: true });
    });

    it('accepts tag with hyphens', () => {
      expect(validateTag('work-related')).toEqual({ valid: true });
    });

    it('accepts tag with underscores', () => {
      expect(validateTag('work_related')).toEqual({ valid: true });
    });

    it('rejects empty tag', () => {
      const result = validateTag('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Tag cannot be empty');
    });

    it('rejects whitespace-only tag', () => {
      const result = validateTag('   ');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Tag cannot be empty');
    });

    it('rejects tag exceeding max length', () => {
      const result = validateTag('a'.repeat(31));
      expect(result.valid).toBe(false);
      expect(result.error).toBe(`Max ${String(MAX_TAG_LENGTH)} characters`);
    });

    it('accepts tag at max length', () => {
      expect(validateTag('a'.repeat(30))).toEqual({ valid: true });
    });

    it('rejects tag with spaces', () => {
      const result = validateTag('work related');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only letters, numbers, hyphens, underscores');
    });

    it('rejects tag with special characters', () => {
      const result = validateTag('work@home');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Only letters, numbers, hyphens, underscores');
    });
  });

  describe('isDuplicateTag', () => {
    it('detects exact duplicate', () => {
      expect(isDuplicateTag('work', ['work', 'home'])).toBe(true);
    });

    it('detects case-insensitive duplicate', () => {
      expect(isDuplicateTag('Work', ['work', 'home'])).toBe(true);
      expect(isDuplicateTag('WORK', ['work', 'home'])).toBe(true);
    });

    it('returns false for non-duplicate', () => {
      expect(isDuplicateTag('urgent', ['work', 'home'])).toBe(false);
    });

    it('handles empty existing array', () => {
      expect(isDuplicateTag('work', [])).toBe(false);
    });

    it('handles whitespace in tag', () => {
      expect(isDuplicateTag('  work  ', ['work', 'home'])).toBe(true);
    });
  });

  describe('parsePastedTags', () => {
    it('parses comma-separated tags', () => {
      expect(parsePastedTags('work, home, urgent')).toEqual(['work', 'home', 'urgent']);
    });

    it('parses semicolon-separated tags', () => {
      expect(parsePastedTags('work; home; urgent')).toEqual(['work', 'home', 'urgent']);
    });

    it('parses newline-separated tags', () => {
      expect(parsePastedTags('work\nhome\nurgent')).toEqual(['work', 'home', 'urgent']);
    });

    it('filters out invalid tags', () => {
      expect(parsePastedTags('work, invalid tag, home')).toEqual(['work', 'home']);
    });

    it('normalizes tags to lowercase', () => {
      expect(parsePastedTags('Work, HOME, Urgent')).toEqual(['work', 'home', 'urgent']);
    });

    it('handles empty strings', () => {
      expect(parsePastedTags('')).toEqual([]);
    });
  });

  describe('filterSuggestions', () => {
    it('filters suggestions by query', () => {
      expect(filterSuggestions('wo', ['work', 'workout', 'home'], [])).toEqual(['work', 'workout']);
    });

    it('excludes already selected tags', () => {
      expect(filterSuggestions('wo', ['work', 'workout'], ['work'])).toEqual(['workout']);
    });

    it('is case-insensitive', () => {
      expect(filterSuggestions('WO', ['work', 'workout'], [])).toEqual(['work', 'workout']);
    });

    it('limits results to specified count', () => {
      const suggestions = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11'];
      expect(filterSuggestions('a', suggestions, [], 5)).toHaveLength(5);
    });

    it('returns empty array for no matches', () => {
      expect(filterSuggestions('xyz', ['work', 'home'], [])).toEqual([]);
    });
  });

  describe('tagsEqual', () => {
    it('returns true for identical tags', () => {
      expect(tagsEqual('work', 'work')).toBe(true);
    });

    it('returns true for case-insensitive match', () => {
      expect(tagsEqual('Work', 'work')).toBe(true);
      expect(tagsEqual('WORK', 'work')).toBe(true);
      expect(tagsEqual('work', 'WORK')).toBe(true);
    });

    it('returns false for different tags', () => {
      expect(tagsEqual('work', 'home')).toBe(false);
    });

    it('handles whitespace', () => {
      expect(tagsEqual('  work  ', 'work')).toBe(true);
      expect(tagsEqual('work', '  work  ')).toBe(true);
    });
  });

  describe('deduplicateTags', () => {
    it('removes exact duplicates', () => {
      expect(deduplicateTags(['work', 'work', 'home'])).toEqual(['work', 'home']);
    });

    it('removes case-insensitive duplicates preserving first occurrence', () => {
      expect(deduplicateTags(['Work', 'work', 'WORK'])).toEqual(['Work']);
    });

    it('preserves order while deduplicating', () => {
      expect(deduplicateTags(['home', 'Work', 'home', 'work'])).toEqual(['home', 'Work']);
    });

    it('handles empty array', () => {
      expect(deduplicateTags([])).toEqual([]);
    });

    it('returns same array if no duplicates', () => {
      expect(deduplicateTags(['work', 'home', 'urgent'])).toEqual(['work', 'home', 'urgent']);
    });
  });

  describe('canonicalizeTagForStorage', () => {
    it('trims whitespace', () => {
      expect(canonicalizeTagForStorage('  work  ')).toBe('work');
    });

    it('collapses internal whitespace', () => {
      expect(canonicalizeTagForStorage('my    tag')).toBe('my tag');
    });

    it('enforces max length', () => {
      const longTag = 'a'.repeat(50);
      expect(canonicalizeTagForStorage(longTag)).toBe('a'.repeat(30));
    });

    it('preserves case', () => {
      expect(canonicalizeTagForStorage('MyTag')).toBe('MyTag');
    });

    it('handles combination of issues', () => {
      const input = '  My    Long    ' + 'a'.repeat(50) + '   ';
      const result = canonicalizeTagForStorage(input);
      expect(result.length).toBeLessThanOrEqual(30);
      expect(result.startsWith('My Long')).toBe(true);
    });
  });
});
