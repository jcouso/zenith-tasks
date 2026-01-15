// src/lib/utils/slug.test.ts

import { describe, it, expect } from 'vitest';
import { generateSlug, generateTagSlug, generateProjectSlug } from './slug';

describe('generateSlug', () => {
  it('converts spaces to hyphens', () => {
    expect(generateSlug('hello world')).toBe('hello-world');
  });

  it('converts to lowercase', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
    expect(generateSlug('UPPERCASE')).toBe('uppercase');
  });

  it('removes special characters', () => {
    expect(generateSlug('hello@world!')).toBe('hello-world');
    expect(generateSlug('test#ing$this%')).toBe('test-ing-this');
  });

  it('handles consecutive spaces', () => {
    expect(generateSlug('hello   world')).toBe('hello-world');
    expect(generateSlug('a     b     c')).toBe('a-b-c');
  });

  it('trims leading/trailing whitespace', () => {
    expect(generateSlug('  hello world  ')).toBe('hello-world');
    expect(generateSlug('\t\nhello\t\n')).toBe('hello');
  });

  it('trims leading/trailing hyphens', () => {
    expect(generateSlug('--hello-world--')).toBe('hello-world');
    expect(generateSlug('---test---')).toBe('test');
  });

  it('handles empty string', () => {
    expect(generateSlug('')).toBe('');
  });

  it('strips diacritics from Unicode', () => {
    expect(generateSlug('café')).toBe('cafe');
    expect(generateSlug('naïve')).toBe('naive');
    expect(generateSlug('résumé')).toBe('resume');
    expect(generateSlug('piñata')).toBe('pinata');
    expect(generateSlug('Ångström')).toBe('angstrom');
  });

  it('handles numbers', () => {
    expect(generateSlug('task 123')).toBe('task-123');
    expect(generateSlug('version 2.0')).toBe('version-2-0');
  });

  it('handles already-slugified input', () => {
    expect(generateSlug('hello-world')).toBe('hello-world');
    expect(generateSlug('already-a-slug')).toBe('already-a-slug');
  });

  it('handles only special characters', () => {
    expect(generateSlug('!!!')).toBe('');
    expect(generateSlug('@#$%')).toBe('');
    expect(generateSlug('---')).toBe('');
  });

  it('respects maxLength parameter', () => {
    expect(generateSlug('hello world', 5)).toBe('hello');
    expect(generateSlug('this is a very long string', 10)).toBe('this-is-a');
    // Should trim trailing hyphen after truncation
    expect(generateSlug('hello-world', 6)).toBe('hello');
  });

  it('handles maxLength edge cases', () => {
    // maxLength of 0 should not limit
    expect(generateSlug('hello', 0)).toBe('hello');
    // Negative maxLength should not limit
    expect(generateSlug('hello', -1)).toBe('hello');
    // maxLength longer than input
    expect(generateSlug('hello', 100)).toBe('hello');
  });

  it('handles numeric-only input', () => {
    expect(generateSlug('123')).toBe('123');
    expect(generateSlug('456 789')).toBe('456-789');
  });

  it('handles mixed content', () => {
    expect(generateSlug('Task #123: Fix the bug!')).toBe('task-123-fix-the-bug');
    expect(generateSlug("User's Profile (v2)")).toBe('user-s-profile-v2');
  });

  it('handles non-ASCII characters (strips them)', () => {
    // Japanese characters should be stripped
    expect(generateSlug('日本語')).toBe('');
    // Mixed should keep only ASCII
    expect(generateSlug('hello 世界')).toBe('hello');
    // Chinese
    expect(generateSlug('中文')).toBe('');
    // Emoji (stripped)
    expect(generateSlug('hello 👋 world')).toBe('hello-world');
  });
});

describe('generateTagSlug', () => {
  it('handles hashtag prefix', () => {
    expect(generateTagSlug('#groceries')).toBe('groceries');
    expect(generateTagSlug('#work')).toBe('work');
  });

  it('normalizes tag names', () => {
    expect(generateTagSlug('Work Items')).toBe('work-items');
    expect(generateTagSlug('MY TAG')).toBe('my-tag');
  });

  it('enforces 30 char max length', () => {
    const longTag = 'this-is-a-very-long-tag-name-that-exceeds-limit';
    const result = generateTagSlug(longTag);

    expect(result.length).toBeLessThanOrEqual(30);
    // After truncation to 30 chars and removing trailing hyphen
    expect(result).toBe('this-is-a-very-long-tag-name-t');
  });

  it('handles combined cases', () => {
    expect(generateTagSlug('#High Priority!')).toBe('high-priority');
    expect(generateTagSlug('# spaced tag ')).toBe('spaced-tag');
  });

  it('handles empty and edge cases', () => {
    expect(generateTagSlug('')).toBe('');
    expect(generateTagSlug('#')).toBe('');
    expect(generateTagSlug('##double')).toBe('double');
  });
});

describe('generateProjectSlug', () => {
  it('handles @ prefix', () => {
    expect(generateProjectSlug('@backend')).toBe('backend');
    expect(generateProjectSlug('@frontend')).toBe('frontend');
  });

  it('normalizes project names', () => {
    expect(generateProjectSlug('My Project')).toBe('my-project');
    expect(generateProjectSlug('BACKEND API')).toBe('backend-api');
  });

  it('enforces 50 char max length', () => {
    const longProject =
      'this-is-a-very-long-project-name-that-definitely-exceeds-the-fifty-character-limit';
    const result = generateProjectSlug(longProject);

    expect(result.length).toBeLessThanOrEqual(50);
    // After truncation to 50 chars and removing trailing hyphen
    expect(result).toBe('this-is-a-very-long-project-name-that-definitely-e');
  });

  it('handles combined cases', () => {
    expect(generateProjectSlug('@Backend API v2!')).toBe('backend-api-v2');
    expect(generateProjectSlug('@ spaced project ')).toBe('spaced-project');
  });

  it('handles empty and edge cases', () => {
    expect(generateProjectSlug('')).toBe('');
    expect(generateProjectSlug('@')).toBe('');
    expect(generateProjectSlug('@@double')).toBe('double');
  });
});
