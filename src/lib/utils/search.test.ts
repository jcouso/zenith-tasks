// src/lib/utils/search.test.ts

import { describe, it, expect } from 'vitest';
import {
  escapeRegExp,
  normalizeText,
  tokenizeQuery,
  textMatchesTokens,
  scoreField,
  highlightField,
  getMatchPreview,
  searchTasks,
} from './search';
import type { Task } from '@/types';

// Helper to create a minimal task for testing
function createTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'test-task-1',
    title: 'Test Task',
    description: null,
    status: 'inbox',
    priority: 'p4',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

describe('search utilities', () => {
  describe('escapeRegExp', () => {
    it('escapes special regex characters', () => {
      expect(escapeRegExp('.*+?^${}()|[]\\')).toBe('\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\');
    });

    it('returns plain text unchanged', () => {
      expect(escapeRegExp('hello world')).toBe('hello world');
    });

    it('escapes parentheses in search terms', () => {
      expect(escapeRegExp('test (1)')).toBe('test \\(1\\)');
    });

    it('handles empty string', () => {
      expect(escapeRegExp('')).toBe('');
    });
  });

  describe('normalizeText', () => {
    it('converts to lowercase', () => {
      expect(normalizeText('Hello World')).toBe('hello world');
    });

    it('trims whitespace', () => {
      expect(normalizeText('  hello  ')).toBe('hello');
    });

    it('collapses multiple spaces', () => {
      expect(normalizeText('hello   world')).toBe('hello world');
    });

    it('handles null input', () => {
      expect(normalizeText(null)).toBe('');
    });

    it('handles undefined input', () => {
      expect(normalizeText(undefined)).toBe('');
    });

    it('handles empty string', () => {
      expect(normalizeText('')).toBe('');
    });
  });

  describe('tokenizeQuery', () => {
    it('splits query into tokens', () => {
      expect(tokenizeQuery('hello world')).toEqual(['hello', 'world']);
    });

    it('normalizes tokens to lowercase', () => {
      expect(tokenizeQuery('Hello WORLD')).toEqual(['hello', 'world']);
    });

    it('handles extra whitespace', () => {
      expect(tokenizeQuery('  hello   world  ')).toEqual(['hello', 'world']);
    });

    it('returns empty array for empty query', () => {
      expect(tokenizeQuery('')).toEqual([]);
    });

    it('returns empty array for whitespace-only query', () => {
      expect(tokenizeQuery('   ')).toEqual([]);
    });

    it('handles single token', () => {
      expect(tokenizeQuery('hello')).toEqual(['hello']);
    });
  });

  describe('textMatchesTokens', () => {
    it('returns true when all tokens match', () => {
      expect(textMatchesTokens('hello world example', ['hello', 'world'])).toBe(true);
    });

    it('returns false when not all tokens match', () => {
      expect(textMatchesTokens('hello world', ['hello', 'missing'])).toBe(false);
    });

    it('returns false for empty tokens array', () => {
      expect(textMatchesTokens('hello world', [])).toBe(false);
    });

    it('returns false when no tokens match', () => {
      expect(textMatchesTokens('hello world', ['foo', 'bar'])).toBe(false);
    });

    it('is case sensitive (expects pre-normalized input)', () => {
      expect(textMatchesTokens('Hello World', ['hello'])).toBe(false);
      expect(textMatchesTokens('hello world', ['hello'])).toBe(true);
    });
  });

  describe('scoreField', () => {
    it('returns 0 for empty text', () => {
      expect(scoreField('', ['hello'], 1)).toBe(0);
    });

    it('returns 0 for empty tokens', () => {
      expect(scoreField('hello world', [], 1)).toBe(0);
    });

    it('returns 0 when tokens do not match', () => {
      expect(scoreField('hello world', ['missing'], 1)).toBe(0);
    });

    it('returns positive score when all tokens match', () => {
      const score = scoreField('hello world', ['hello', 'world'], 1);
      expect(score).toBeGreaterThan(0);
    });

    it('applies weight multiplier', () => {
      const score1 = scoreField('hello world', ['hello'], 1);
      const score3 = scoreField('hello world', ['hello'], 3);
      expect(score3).toBeGreaterThan(score1);
    });

    it('gives higher score for earlier matches (position bonus)', () => {
      // "hello" at start should score higher than match at end
      const scoreStart = scoreField('hello this is a long text', ['hello'], 1);
      const scoreEnd = scoreField('this is a long text hello', ['hello'], 1);
      expect(scoreStart).toBeGreaterThan(scoreEnd);
    });
  });

  describe('highlightField', () => {
    it('returns single non-match segment for empty tokens', () => {
      expect(highlightField('hello world', [])).toEqual([{ text: 'hello world', isMatch: false }]);
    });

    it('returns empty array for empty text', () => {
      expect(highlightField('', ['hello'])).toEqual([]);
    });

    it('highlights matching text', () => {
      const segments = highlightField('hello world', ['world']);
      expect(segments).toEqual([
        { text: 'hello ', isMatch: false },
        { text: 'world', isMatch: true },
      ]);
    });

    it('handles multiple matches', () => {
      const segments = highlightField('test test test', ['test']);
      expect(segments).toEqual([
        { text: 'test', isMatch: true },
        { text: ' ', isMatch: false },
        { text: 'test', isMatch: true },
        { text: ' ', isMatch: false },
        { text: 'test', isMatch: true },
      ]);
    });

    it('handles multiple different tokens', () => {
      const segments = highlightField('hello world foo', ['hello', 'foo']);
      expect(segments).toEqual([
        { text: 'hello', isMatch: true },
        { text: ' world ', isMatch: false },
        { text: 'foo', isMatch: true },
      ]);
    });

    it('is case insensitive', () => {
      const segments = highlightField('Hello World', ['world']);
      expect(segments).toEqual([
        { text: 'Hello ', isMatch: false },
        { text: 'World', isMatch: true },
      ]);
    });

    it('handles special regex characters safely', () => {
      // Should not throw regex error
      const segments = highlightField('test (1) value', ['(1)']);
      expect(segments).toEqual([
        { text: 'test ', isMatch: false },
        { text: '(1)', isMatch: true },
        { text: ' value', isMatch: false },
      ]);
    });

    it('handles overlapping potential matches correctly', () => {
      // "ana" appears twice in "banana" but regex should handle it
      const segments = highlightField('banana', ['ana']);
      expect(segments[0]).toEqual({ text: 'b', isMatch: false });
      expect(segments[1]).toEqual({ text: 'ana', isMatch: true });
      // The second "ana" overlaps so regex handles first match only
    });

    it('handles no matches', () => {
      const segments = highlightField('hello world', ['missing']);
      expect(segments).toEqual([{ text: 'hello world', isMatch: false }]);
    });
  });

  describe('getMatchPreview', () => {
    it('returns truncated text for empty tokens', () => {
      const longText = 'a'.repeat(150);
      const preview = getMatchPreview(longText, []);
      expect(preview.length).toBeLessThanOrEqual(103); // 100 + '...'
      expect(preview.endsWith('...')).toBe(true);
    });

    it('returns empty string for empty text', () => {
      expect(getMatchPreview('', ['hello'])).toBe('');
    });

    it('shows context around first match', () => {
      const text = 'a'.repeat(50) + 'hello' + 'b'.repeat(50);
      const preview = getMatchPreview(text, ['hello']);
      expect(preview).toContain('hello');
      expect(preview.startsWith('...')).toBe(true);
    });

    it('does not add prefix ellipsis when match is at start', () => {
      const text = 'hello world this is a test';
      const preview = getMatchPreview(text, ['hello']);
      expect(preview.startsWith('hello')).toBe(true);
    });
  });

  describe('searchTasks', () => {
    it('returns empty array for empty query', () => {
      const tasks = [createTask({ title: 'Test' })];
      const { results, totalMatches } = searchTasks(tasks, '');
      expect(results).toEqual([]);
      expect(totalMatches).toBe(0);
    });

    it('returns empty array for whitespace-only query', () => {
      const tasks = [createTask({ title: 'Test' })];
      const { results } = searchTasks(tasks, '   ');
      expect(results).toEqual([]);
    });

    it('finds tasks by exact title match', () => {
      const tasks = [
        createTask({ id: '1', title: 'Buy groceries' }),
        createTask({ id: '2', title: 'Other task' }),
      ];
      const { results } = searchTasks(tasks, 'Buy groceries');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
    });

    it('finds tasks by partial title match', () => {
      const tasks = [
        createTask({ id: '1', title: 'Buy groceries for dinner' }),
        createTask({ id: '2', title: 'Other task' }),
      ];
      const { results } = searchTasks(tasks, 'grocer');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
    });

    it('is case insensitive', () => {
      const tasks = [createTask({ id: '1', title: 'Buy GROCERIES' })];
      const { results } = searchTasks(tasks, 'groceries');
      expect(results).toHaveLength(1);
    });

    it('finds tasks by description match', () => {
      const tasks = [
        createTask({ id: '1', title: 'Task', description: 'This has important details' }),
        createTask({ id: '2', title: 'Other task', description: null }),
      ];
      const { results } = searchTasks(tasks, 'important');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
      expect(results[0]!.matchedFields).toContain('description');
    });

    it('finds tasks by notes content', () => {
      const tasks = [
        createTask({
          id: '1',
          title: 'Task',
          notes: [
            { id: 'n1', content: 'Remember to call John', createdAt: '2024-01-01T00:00:00Z' },
          ],
        }),
        createTask({ id: '2', title: 'Other task' }),
      ];
      const { results } = searchTasks(tasks, 'John');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
      expect(results[0]!.matchedFields).toContain('notes');
    });

    it('ranks title matches higher than description matches', () => {
      const tasks = [
        createTask({ id: 'desc', title: 'Other', description: 'The search term here' }),
        createTask({ id: 'title', title: 'The search term here', description: null }),
      ];
      const { results } = searchTasks(tasks, 'search term');
      expect(results[0]!.task.id).toBe('title');
      expect(results[0]!.score).toBeGreaterThan(results[1]!.score);
    });

    it('handles special regex characters without throwing', () => {
      const tasks = [createTask({ id: '1', title: 'test (1) value' })];
      // Should not throw
      expect(() => searchTasks(tasks, 'test (1)')).not.toThrow();
      const { results } = searchTasks(tasks, 'test (1)');
      expect(results).toHaveLength(1);
    });

    it('handles multiple search terms with AND semantics', () => {
      const tasks = [
        createTask({ id: '1', title: 'Buy milk at store' }),
        createTask({ id: '2', title: 'Buy bread' }),
        createTask({ id: '3', title: 'Drink milk' }),
      ];
      // Should match only task that has both "buy" and "milk"
      const { results } = searchTasks(tasks, 'buy milk');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
    });

    it('excludes archived tasks', () => {
      const tasks = [
        createTask({ id: '1', title: 'Active task', status: 'inbox' }),
        createTask({ id: '2', title: 'Archived task', status: 'archived' }),
      ];
      const { results } = searchTasks(tasks, 'task');
      expect(results).toHaveLength(1);
      expect(results[0]!.task.id).toBe('1');
    });

    it('includes completed tasks', () => {
      const tasks = [
        createTask({
          id: '1',
          title: 'Completed task',
          status: 'done',
          completedAt: '2024-01-01T00:00:00Z',
        }),
      ];
      const { results } = searchTasks(tasks, 'Completed');
      expect(results).toHaveLength(1);
    });

    it('respects limit option', () => {
      const tasks = Array.from({ length: 100 }, (_, i) =>
        createTask({ id: `id-${String(i)}`, title: `Task ${String(i)}` })
      );
      const { results, totalMatches } = searchTasks(tasks, 'Task', { limit: 10 });
      expect(results).toHaveLength(10);
      expect(totalMatches).toBe(100);
    });

    it('returns totalMatches count accurately', () => {
      const tasks = Array.from({ length: 75 }, (_, i) =>
        createTask({ id: `id-${String(i)}`, title: `Matching task ${String(i)}` })
      );
      const { results, totalMatches } = searchTasks(tasks, 'Matching');
      expect(results).toHaveLength(50); // default limit
      expect(totalMatches).toBe(75);
    });

    it('handles null description safely', () => {
      const tasks = [createTask({ title: 'Task', description: null })];
      expect(() => searchTasks(tasks, 'task')).not.toThrow();
    });

    it('handles empty notes array safely', () => {
      const tasks = [createTask({ title: 'Task', notes: [] })];
      expect(() => searchTasks(tasks, 'task')).not.toThrow();
    });

    // Note: This test was previously checking for undefined notes,
    // but the Task type guarantees notes is always an array.
    // Runtime protection for corrupted data is handled at the data layer,
    // not in the search function.

    it('returns results sorted by score descending', () => {
      const tasks = [
        createTask({ id: '1', title: 'match at end long text match' }),
        createTask({ id: '2', title: 'match start' }),
        createTask({ id: '3', description: 'only match in description' }),
      ];
      const { results } = searchTasks(tasks, 'match');
      // Title matches should be before description matches
      expect(results.slice(0, 2).every((r) => r.matchedFields.includes('title'))).toBe(true);
    });

    it('tracks matched fields correctly', () => {
      const tasks = [
        createTask({
          id: '1',
          title: 'keyword in title',
          description: 'keyword in description',
          notes: [{ id: 'n1', content: 'keyword in notes', createdAt: '2024-01-01T00:00:00Z' }],
        }),
      ];
      const { results } = searchTasks(tasks, 'keyword');
      expect(results[0]!.matchedFields).toContain('title');
      expect(results[0]!.matchedFields).toContain('description');
      expect(results[0]!.matchedFields).toContain('notes');
    });
  });
});
