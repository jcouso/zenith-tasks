// src/utils/__tests__/tagUtils.test.ts

import { describe, it, expect } from 'vitest';
import {
  canonicalizeTag,
  normalizeTaskTags,
  extractAllTags,
  groupTasksByTag,
  filterTasksByTagsIntersection,
  countUntaggedTasks,
  getTagCounts,
  NO_TAGS_KEY,
  NO_TAGS_DISPLAY,
} from '../tagUtils';
import type { Task } from '@/types';

// Helper to create minimal mock tasks
function createMockTask(overrides: Partial<Task> = {}): Task {
  return {
    id: overrides.id ?? `task-${Math.random().toString(36).slice(2, 9)}`,
    title: overrides.title ?? 'Test Task',
    description: overrides.description ?? null,
    status: overrides.status ?? 'inbox',
    priority: overrides.priority ?? 'p3',
    dueDate: overrides.dueDate ?? null,
    dueTime: overrides.dueTime ?? null,
    tags: overrides.tags ?? [],
    project: overrides.project ?? null,
    recurrence: overrides.recurrence ?? null,
    subtasks: overrides.subtasks ?? [],
    notes: overrides.notes ?? [],
    createdAt: overrides.createdAt ?? new Date().toISOString(),
    updatedAt: overrides.updatedAt ?? new Date().toISOString(),
    completedAt: overrides.completedAt ?? null,
    order: overrides.order ?? 0,
  };
}

describe('tagUtils', () => {
  describe('canonicalizeTag', () => {
    it('trims whitespace from tag', () => {
      expect(canonicalizeTag('  work  ')).toBe('work');
      expect(canonicalizeTag('\ttag\n')).toBe('tag');
    });

    it('converts tag to lowercase', () => {
      expect(canonicalizeTag('Work')).toBe('work');
      expect(canonicalizeTag('URGENT')).toBe('urgent');
      expect(canonicalizeTag('MyProject')).toBe('myproject');
    });

    it('handles already lowercase trimmed tags', () => {
      expect(canonicalizeTag('simple')).toBe('simple');
    });

    it('handles empty string', () => {
      expect(canonicalizeTag('')).toBe('');
    });
  });

  describe('normalizeTaskTags', () => {
    it('returns empty array for null/undefined', () => {
      expect(normalizeTaskTags(null)).toEqual([]);
      expect(normalizeTaskTags(undefined)).toEqual([]);
    });

    it('returns empty array for non-array values', () => {
      expect(normalizeTaskTags('string')).toEqual([]);
      expect(normalizeTaskTags(123)).toEqual([]);
      expect(normalizeTaskTags({})).toEqual([]);
    });

    it('filters out non-string values', () => {
      expect(normalizeTaskTags(['valid', 123, null, 'another'])).toEqual(['valid', 'another']);
    });

    it('filters out empty and whitespace-only strings', () => {
      expect(normalizeTaskTags(['valid', '', '   ', 'another'])).toEqual(['valid', 'another']);
    });

    it('trims whitespace from tags but preserves original case', () => {
      expect(normalizeTaskTags(['  Work  ', '\tHome\n'])).toEqual(['Work', 'Home']);
    });

    it('deduplicates by canonical form, keeping first occurrence', () => {
      expect(normalizeTaskTags(['Work', 'work', 'WORK'])).toEqual(['Work']);
      expect(normalizeTaskTags(['home', 'Home', 'HOME'])).toEqual(['home']);
    });

    it('handles mixed valid and invalid values', () => {
      const input = ['Work', null, 'work', '', 'Personal', 123, '  work  ', 'personal'];
      expect(normalizeTaskTags(input)).toEqual(['Work', 'Personal']);
    });
  });

  describe('extractAllTags', () => {
    it('returns empty array for empty tasks array', () => {
      expect(extractAllTags([])).toEqual([]);
    });

    it('extracts all unique tags from tasks', () => {
      const tasks = [
        createMockTask({ tags: ['work', 'urgent'] }),
        createMockTask({ tags: ['home', 'work'] }),
        createMockTask({ tags: ['personal'] }),
      ];

      const tags = extractAllTags(tasks);

      expect(tags).toHaveLength(4);
      expect(tags.map((t) => t.canonical)).toEqual(['home', 'personal', 'urgent', 'work']);
    });

    it('correctly counts tasks per tag', () => {
      const tasks = [
        createMockTask({ tags: ['work', 'urgent'] }),
        createMockTask({ tags: ['home', 'work'] }),
        createMockTask({ tags: ['work'] }),
      ];

      const tags = extractAllTags(tasks);

      const workTag = tags.find((t) => t.canonical === 'work');
      const homeTag = tags.find((t) => t.canonical === 'home');
      const urgentTag = tags.find((t) => t.canonical === 'urgent');

      expect(workTag?.count).toBe(3);
      expect(homeTag?.count).toBe(1);
      expect(urgentTag?.count).toBe(1);
    });

    it('excludes archived tasks', () => {
      const tasks = [
        createMockTask({ tags: ['work'], status: 'inbox' }),
        createMockTask({ tags: ['archived-tag'], status: 'archived' }),
        createMockTask({ tags: ['home'], status: 'done' }),
      ];

      const tags = extractAllTags(tasks);

      expect(tags.map((t) => t.canonical)).toEqual(['home', 'work']);
      expect(tags.find((t) => t.canonical === 'archived-tag')).toBeUndefined();
    });

    it('sorts tags alphabetically by canonical form', () => {
      const tasks = [
        createMockTask({ tags: ['Zebra'] }),
        createMockTask({ tags: ['alpha'] }),
        createMockTask({ tags: ['BETA'] }),
      ];

      const tags = extractAllTags(tasks);

      expect(tags.map((t) => t.canonical)).toEqual(['alpha', 'beta', 'zebra']);
    });

    it('preserves display form from first occurrence', () => {
      const tasks = [
        createMockTask({ tags: ['Work'] }),
        createMockTask({ tags: ['work'] }),
        createMockTask({ tags: ['WORK'] }),
      ];

      const tags = extractAllTags(tasks);

      expect(tags).toHaveLength(1);
      expect(tags[0]!.canonical).toBe('work');
      expect(tags[0]!.display).toBe('Work'); // First occurrence
      expect(tags[0]!.count).toBe(3);
    });

    it('handles tasks with no tags', () => {
      const tasks = [
        createMockTask({ tags: [] }),
        createMockTask({ tags: ['work'] }),
        createMockTask({ tags: [] }),
      ];

      const tags = extractAllTags(tasks);

      expect(tags).toHaveLength(1);
      expect(tags[0]!.canonical).toBe('work');
    });
  });

  describe('groupTasksByTag', () => {
    it('returns empty array for empty tasks array', () => {
      expect(groupTasksByTag([])).toEqual([]);
    });

    it('groups tasks by tag', () => {
      const task1 = createMockTask({ id: 't1', tags: ['work', 'urgent'] });
      const task2 = createMockTask({ id: 't2', tags: ['home', 'work'] });
      const task3 = createMockTask({ id: 't3', tags: ['personal'] });

      const groups = groupTasksByTag([task1, task2, task3]);

      expect(groups).toHaveLength(4);
      expect(groups.map((g) => g.canonical)).toEqual(['home', 'personal', 'urgent', 'work']);

      const workGroup = groups.find((g) => g.canonical === 'work');
      expect(workGroup?.taskIds).toEqual(['t1', 't2']);
    });

    it('places a task in multiple groups if it has multiple tags', () => {
      const task = createMockTask({ id: 'multi', tags: ['work', 'home', 'urgent'] });

      const groups = groupTasksByTag([task]);

      expect(groups).toHaveLength(3);
      groups.forEach((group) => {
        expect(group.taskIds).toContain('multi');
      });
    });

    it('places untagged tasks in NO_TAGS group', () => {
      const taggedTask = createMockTask({ id: 't1', tags: ['work'] });
      const untaggedTask1 = createMockTask({ id: 't2', tags: [] });
      const untaggedTask2 = createMockTask({ id: 't3', tags: [] });

      const groups = groupTasksByTag([taggedTask, untaggedTask1, untaggedTask2]);

      const noTagsGroup = groups.find((g) => g.canonical === NO_TAGS_KEY);
      expect(noTagsGroup).toBeDefined();
      expect(noTagsGroup?.display).toBe(NO_TAGS_DISPLAY);
      expect(noTagsGroup?.taskIds).toEqual(['t2', 't3']);
    });

    it('excludes archived tasks', () => {
      const activeTask = createMockTask({ id: 't1', tags: ['work'], status: 'inbox' });
      const archivedTask = createMockTask({ id: 't2', tags: ['work'], status: 'archived' });

      const groups = groupTasksByTag([activeTask, archivedTask]);

      const workGroup = groups.find((g) => g.canonical === 'work');
      expect(workGroup?.taskIds).toEqual(['t1']);
    });

    it('sorts groups alphabetically with NO_TAGS last', () => {
      const tasks = [
        createMockTask({ tags: ['zebra'] }),
        createMockTask({ tags: ['alpha'] }),
        createMockTask({ tags: [] }),
        createMockTask({ tags: ['beta'] }),
      ];

      const groups = groupTasksByTag(tasks);

      expect(groups.map((g) => g.canonical)).toEqual(['alpha', 'beta', 'zebra', NO_TAGS_KEY]);
    });
  });

  describe('filterTasksByTagsIntersection', () => {
    it('returns empty array when no tags selected', () => {
      const tasks = [createMockTask({ tags: ['work'] })];

      expect(filterTasksByTagsIntersection(tasks, [])).toEqual([]);
    });

    it('filters by single tag', () => {
      const task1 = createMockTask({ id: 't1', tags: ['work', 'urgent'], order: 1 });
      const task2 = createMockTask({ id: 't2', tags: ['home'], order: 2 });
      const task3 = createMockTask({ id: 't3', tags: ['work'], order: 3 });

      const filtered = filterTasksByTagsIntersection([task1, task2, task3], ['work']);

      expect(filtered.map((t) => t.id)).toEqual(['t1', 't3']);
    });

    it('filters by multiple tags using AND logic (intersection)', () => {
      const task1 = createMockTask({ id: 't1', tags: ['work', 'urgent'], order: 1 });
      const task2 = createMockTask({ id: 't2', tags: ['work'], order: 2 });
      const task3 = createMockTask({ id: 't3', tags: ['work', 'urgent', 'important'], order: 3 });

      const filtered = filterTasksByTagsIntersection([task1, task2, task3], ['work', 'urgent']);

      expect(filtered.map((t) => t.id)).toEqual(['t1', 't3']);
    });

    it('returns empty array when no tasks match all selected tags', () => {
      const task1 = createMockTask({ id: 't1', tags: ['work'] });
      const task2 = createMockTask({ id: 't2', tags: ['urgent'] });

      const filtered = filterTasksByTagsIntersection([task1, task2], ['work', 'urgent']);

      expect(filtered).toEqual([]);
    });

    it('excludes archived tasks', () => {
      const activeTask = createMockTask({ id: 't1', tags: ['work'], status: 'inbox' });
      const archivedTask = createMockTask({ id: 't2', tags: ['work'], status: 'archived' });

      const filtered = filterTasksByTagsIntersection([activeTask, archivedTask], ['work']);

      expect(filtered.map((t) => t.id)).toEqual(['t1']);
    });

    it('sorts results by order field', () => {
      const task1 = createMockTask({ id: 't1', tags: ['work'], order: 3 });
      const task2 = createMockTask({ id: 't2', tags: ['work'], order: 1 });
      const task3 = createMockTask({ id: 't3', tags: ['work'], order: 2 });

      const filtered = filterTasksByTagsIntersection([task1, task2, task3], ['work']);

      expect(filtered.map((t) => t.id)).toEqual(['t2', 't3', 't1']);
    });

    it('handles case-insensitive tag matching', () => {
      const task = createMockTask({ id: 't1', tags: ['Work'] });

      const filtered = filterTasksByTagsIntersection([task], ['work']);

      expect(filtered.map((t) => t.id)).toEqual(['t1']);
    });
  });

  describe('countUntaggedTasks', () => {
    it('returns 0 for empty tasks array', () => {
      expect(countUntaggedTasks([])).toBe(0);
    });

    it('counts tasks with no tags', () => {
      const tasks = [
        createMockTask({ tags: [] }),
        createMockTask({ tags: ['work'] }),
        createMockTask({ tags: [] }),
        createMockTask({ tags: ['home'] }),
      ];

      expect(countUntaggedTasks(tasks)).toBe(2);
    });

    it('excludes archived tasks', () => {
      const tasks = [
        createMockTask({ tags: [], status: 'inbox' }),
        createMockTask({ tags: [], status: 'archived' }),
      ];

      expect(countUntaggedTasks(tasks)).toBe(1);
    });

    it('handles tasks with invalid tags as untagged', () => {
      const tasks = [
        createMockTask({ tags: ['', '   '] as unknown as string[] }), // Invalid tags
        createMockTask({ tags: ['valid'] }),
      ];

      expect(countUntaggedTasks(tasks)).toBe(1);
    });
  });

  describe('getTagCounts', () => {
    it('returns empty map for empty tasks array', () => {
      const counts = getTagCounts([]);

      expect(counts.size).toBe(0);
    });

    it('counts tasks per tag correctly', () => {
      const tasks = [
        createMockTask({ tags: ['work', 'urgent'] }),
        createMockTask({ tags: ['work', 'home'] }),
        createMockTask({ tags: ['work'] }),
        createMockTask({ tags: ['personal'] }),
      ];

      const counts = getTagCounts(tasks);

      expect(counts.get('work')).toBe(3);
      expect(counts.get('urgent')).toBe(1);
      expect(counts.get('home')).toBe(1);
      expect(counts.get('personal')).toBe(1);
    });

    it('excludes archived tasks', () => {
      const tasks = [
        createMockTask({ tags: ['work'], status: 'inbox' }),
        createMockTask({ tags: ['work'], status: 'archived' }),
      ];

      const counts = getTagCounts(tasks);

      expect(counts.get('work')).toBe(1);
    });

    it('uses canonical (lowercase) form as keys', () => {
      const tasks = [
        createMockTask({ tags: ['Work'] }),
        createMockTask({ tags: ['WORK'] }),
        createMockTask({ tags: ['work'] }),
      ];

      const counts = getTagCounts(tasks);

      expect(counts.get('work')).toBe(3);
      expect(counts.get('Work')).toBeUndefined();
      expect(counts.get('WORK')).toBeUndefined();
    });
  });

  describe('constants', () => {
    it('NO_TAGS_KEY is a sentinel value unlikely to be user input', () => {
      expect(NO_TAGS_KEY).toBe('__NO_TAGS__');
      expect(NO_TAGS_KEY.startsWith('_')).toBe(true);
    });

    it('NO_TAGS_DISPLAY is user-friendly label', () => {
      expect(NO_TAGS_DISPLAY).toBe('No Tags');
    });
  });

  describe('edge cases', () => {
    it('handles task with maximum 10 tags', () => {
      const tags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
      const task = createMockTask({ tags });

      const groups = groupTasksByTag([task]);

      expect(groups).toHaveLength(10);
      groups.forEach((group) => {
        expect(group.taskIds).toContain(task.id);
      });
    });

    it('handles special characters in tags', () => {
      const task = createMockTask({
        tags: ['tag-with-dash', 'tag_with_underscore', 'tag.with.dot'],
      });

      const allTags = extractAllTags([task]);

      // Just verify all tags are extracted, order depends on localeCompare implementation
      expect(allTags).toHaveLength(3);
      expect(allTags.map((t) => t.canonical)).toContain('tag-with-dash');
      expect(allTags.map((t) => t.canonical)).toContain('tag_with_underscore');
      expect(allTags.map((t) => t.canonical)).toContain('tag.with.dot');
    });

    it('handles unicode in tags', () => {
      const task = createMockTask({ tags: ['日本語', 'émoji', 'кириллица'] });

      const allTags = extractAllTags([task]);

      expect(allTags).toHaveLength(3);
    });

    it('handles very long tag names', () => {
      const longTag = 'a'.repeat(100);
      const task = createMockTask({ tags: [longTag] });

      const allTags = extractAllTags([task]);

      expect(allTags[0]!.display).toBe(longTag);
    });
  });
});
