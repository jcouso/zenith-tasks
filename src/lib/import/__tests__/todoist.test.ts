// src/lib/import/__tests__/todoist.test.ts

import { describe, it, expect } from 'vitest';
import {
  mapTodoistPriority,
  mapTodoistStatus,
  parseTodoistDue,
  normalizeLabel,
  normalizeLabels,
} from '../todoist';
import type { TodoistDue } from '../todoist';

// ============================================================================
// mapTodoistPriority Tests
// ============================================================================

describe('mapTodoistPriority', () => {
  describe('correctly inverts scale', () => {
    it('maps priority 4 to p1 (urgent)', () => {
      expect(mapTodoistPriority(4)).toBe('p1');
    });

    it('maps priority 3 to p2 (high)', () => {
      expect(mapTodoistPriority(3)).toBe('p2');
    });

    it('maps priority 2 to p3 (medium)', () => {
      expect(mapTodoistPriority(2)).toBe('p3');
    });

    it('maps priority 1 to p4 (low)', () => {
      expect(mapTodoistPriority(1)).toBe('p4');
    });
  });

  describe('edge cases', () => {
    it('defaults to p4 for undefined', () => {
      expect(mapTodoistPriority(undefined)).toBe('p4');
    });

    it('defaults to p4 for out-of-range values', () => {
      expect(mapTodoistPriority(0)).toBe('p4');
      expect(mapTodoistPriority(5)).toBe('p4');
      expect(mapTodoistPriority(-1)).toBe('p4');
    });
  });
});

// ============================================================================
// mapTodoistStatus Tests
// ============================================================================

describe('mapTodoistStatus', () => {
  describe('maps checked values', () => {
    it('maps checked=1 to done', () => {
      expect(mapTodoistStatus(1)).toBe('done');
    });

    it('maps checked=0 to inbox', () => {
      expect(mapTodoistStatus(0)).toBe('inbox');
    });
  });

  describe('edge cases', () => {
    it('maps undefined to inbox', () => {
      expect(mapTodoistStatus(undefined)).toBe('inbox');
    });

    it('maps other values to inbox', () => {
      expect(mapTodoistStatus(2)).toBe('inbox');
      expect(mapTodoistStatus(-1)).toBe('inbox');
    });
  });
});

// ============================================================================
// parseTodoistDue Tests
// ============================================================================

describe('parseTodoistDue', () => {
  describe('handles various formats', () => {
    it('parses date-only due', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
      };
      const result = parseTodoistDue(due);
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.dueTime).toBeNull();
      expect(result.isRecurring).toBe(false);
    });

    it('parses datetime due', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: '2024-01-20T14:30:00Z',
      };
      const result = parseTodoistDue(due);
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.dueTime).toBe('14:30');
      expect(result.isRecurring).toBe(false);
    });

    it('parses recurring due', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        string: 'every monday',
        is_recurring: true,
      };
      const result = parseTodoistDue(due);
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.isRecurring).toBe(true);
      expect(result.recurringString).toBe('every monday');
    });

    it('handles datetime with timezone offset', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: '2024-01-20T09:00:00-05:00',
      };
      const result = parseTodoistDue(due);
      // Note: UTC time would be 14:00
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.dueTime).toBe('14:00');
    });

    it('handles datetime with milliseconds', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: '2024-01-20T14:30:45.123Z',
      };
      const result = parseTodoistDue(due);
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.dueTime).toBe('14:30');
    });
  });

  describe('handles null/undefined', () => {
    it('handles null due', () => {
      const result = parseTodoistDue(null);
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.isRecurring).toBe(false);
    });

    it('handles undefined due', () => {
      const result = parseTodoistDue(undefined);
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.isRecurring).toBe(false);
    });
  });

  describe('handles malformed data', () => {
    it('handles invalid datetime gracefully', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: 'invalid-datetime',
      };
      const result = parseTodoistDue(due);
      // Should fall back to date-only
      expect(result.dueDate).toBe('2024-01-20');
      expect(result.dueTime).toBeNull();
    });

    it('handles missing date with valid datetime', () => {
      const due = {
        date: '',
        datetime: '2024-01-20T14:30:00Z',
      } as TodoistDue;
      const result = parseTodoistDue(due);
      // Should extract from datetime
      expect(result.dueDate).toBe('2024-01-20');
    });
  });

  describe('handles edge times', () => {
    it('handles midnight', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: '2024-01-20T00:00:00Z',
      };
      const result = parseTodoistDue(due);
      expect(result.dueTime).toBe('00:00');
    });

    it('handles 23:59', () => {
      const due: TodoistDue = {
        date: '2024-01-20',
        datetime: '2024-01-20T23:59:00Z',
      };
      const result = parseTodoistDue(due);
      expect(result.dueTime).toBe('23:59');
    });
  });
});

// ============================================================================
// normalizeLabel Tests
// ============================================================================

describe('normalizeLabel', () => {
  describe('basic normalization', () => {
    it('trims whitespace', () => {
      expect(normalizeLabel('  work  ')).toBe('work');
    });

    it('converts to lowercase', () => {
      expect(normalizeLabel('URGENT')).toBe('urgent');
      expect(normalizeLabel('WorkTask')).toBe('worktask');
    });

    it('preserves valid characters', () => {
      expect(normalizeLabel('work-task')).toBe('work-task');
      expect(normalizeLabel('work_task')).toBe('work_task');
      expect(normalizeLabel('task123')).toBe('task123');
    });
  });

  describe('removes invalid characters', () => {
    it('removes spaces from middle', () => {
      expect(normalizeLabel('work task')).toBe('worktask');
    });

    it('removes special characters', () => {
      expect(normalizeLabel('work@task')).toBe('worktask');
      expect(normalizeLabel('#hashtag')).toBe('hashtag');
      expect(normalizeLabel('task!')).toBe('task');
    });

    it('removes unicode/emoji', () => {
      expect(normalizeLabel('task🚀')).toBe('task');
    });
  });

  describe('length validation', () => {
    it('returns null for empty result', () => {
      expect(normalizeLabel('')).toBeNull();
      expect(normalizeLabel('   ')).toBeNull();
      expect(normalizeLabel('@#$%')).toBeNull(); // All invalid chars
    });

    it('returns null for > 30 chars', () => {
      expect(normalizeLabel('a'.repeat(31))).toBeNull();
    });

    it('returns valid 30 char label', () => {
      expect(normalizeLabel('a'.repeat(30))).toBe('a'.repeat(30));
    });
  });
});

// ============================================================================
// normalizeLabels Tests
// ============================================================================

describe('normalizeLabels', () => {
  describe('basic operations', () => {
    it('normalizes array of labels', () => {
      const labels = ['Work', '  URGENT  ', 'follow-up'];
      expect(normalizeLabels(labels)).toEqual(['work', 'urgent', 'follow-up']);
    });

    it('handles empty array', () => {
      expect(normalizeLabels([])).toEqual([]);
    });

    it('handles undefined', () => {
      expect(normalizeLabels(undefined)).toEqual([]);
    });
  });

  describe('filtering', () => {
    it('filters out invalid labels', () => {
      const labels = ['valid', '', '@@@', 'also-valid'];
      expect(normalizeLabels(labels)).toEqual(['valid', 'also-valid']);
    });

    it('filters out too-long labels', () => {
      const labels = ['short', 'a'.repeat(31), 'medium'];
      expect(normalizeLabels(labels)).toEqual(['short', 'medium']);
    });
  });

  describe('deduplication', () => {
    it('removes duplicate labels', () => {
      const labels = ['work', 'WORK', 'Work', 'task'];
      expect(normalizeLabels(labels)).toEqual(['work', 'task']);
    });
  });

  describe('limit enforcement', () => {
    it('limits to 10 tags', () => {
      const labels = Array.from({ length: 15 }, (_, i) => `tag${String(i)}`);
      const result = normalizeLabels(labels);
      expect(result).toHaveLength(10);
      expect(result[0]).toBe('tag0');
      expect(result[9]).toBe('tag9');
    });

    it('applies limit after deduplication', () => {
      // 5 unique + 5 duplicates = 5 after dedup
      const labels = ['a', 'b', 'c', 'd', 'e', 'A', 'B', 'C', 'D', 'E'];
      expect(normalizeLabels(labels)).toHaveLength(5);
    });
  });
});
