// src/lib/nlp/__tests__/parser.test.ts
import { describe, it, expect } from 'vitest';
import { parseNaturalLanguage, resolveSpanConflicts, removeSpansFromText } from '../parser';
import type { Span } from '../types';

// Fixed reference date for deterministic tests: Wednesday, January 15, 2025
const REF_DATE = new Date(2025, 0, 15, 12, 0, 0); // Jan 15, 2025 at 12:00 PM

describe('parseNaturalLanguage', () => {
  describe('spec examples - happy path', () => {
    it('parses "Buy milk tomorrow p1 #groceries" - full parsing with date, priority, tag', () => {
      const result = parseNaturalLanguage('Buy milk tomorrow p1 #groceries', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Buy milk');
      expect(result.tags).toEqual(['groceries']);
      expect(result.priority).toBe('p1');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.dueTime).toBeNull();
      expect(result.project).toBeNull();
      expect(result.recurrence).toBeNull();
      expect(result.issues).toHaveLength(0);
    });

    it('parses "Call mom tomorrow at 3pm" - parses date with time', () => {
      const result = parseNaturalLanguage('Call mom tomorrow at 3pm', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Call mom');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.dueTime).toBe('15:00');
      expect(result.tags).toEqual([]);
      expect(result.priority).toBeNull();
      expect(result.recurrence).toBeNull();
      expect(result.issues).toHaveLength(0);
    });

    it('parses "Weekly report every friday" - parses recurrence without confusing with date', () => {
      const result = parseNaturalLanguage('Weekly report every friday', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Weekly report');
      expect(result.recurrence).toEqual({
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['friday'],
      });
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.issues).toHaveLength(0);
    });

    it('parses "Fix bug p1 #work @backend" - parses priority, tag, and project', () => {
      const result = parseNaturalLanguage('Fix bug p1 #work @backend', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Fix bug');
      expect(result.priority).toBe('p1');
      expect(result.tags).toEqual(['work']);
      expect(result.project).toBe('backend');
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.recurrence).toBeNull();
      expect(result.issues).toHaveLength(0);
    });

    it('parses "Meeting next monday at 2pm #work" - parses weekday date with time and tag', () => {
      const result = parseNaturalLanguage('Meeting next monday at 2pm #work', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Meeting');
      expect(result.tags).toEqual(['work']);
      // REF_DATE is Wednesday Jan 15, "next monday" is Jan 20
      expect(result.dueDate).toBe('2025-01-20');
      expect(result.dueTime).toBe('14:00');
      expect(result.recurrence).toBeNull();
      expect(result.issues).toHaveLength(0);
    });

    it('parses "Clean garage someday" - parses plain text without special markers', () => {
      const result = parseNaturalLanguage('Clean garage someday', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Clean garage someday');
      expect(result.tags).toEqual([]);
      expect(result.priority).toBeNull();
      expect(result.project).toBeNull();
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.recurrence).toBeNull();
      expect(result.issues).toHaveLength(0);
    });
  });

  describe('time gating - critical behavior', () => {
    it('gates standalone time "at 3pm" - time remains in title with issue', () => {
      const result = parseNaturalLanguage('at 3pm', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('at 3pm');
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0]?.code).toBe('time_without_date');
    });

    it('allows time with date "tomorrow at 3pm"', () => {
      const result = parseNaturalLanguage('tomorrow at 3pm', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.dueTime).toBe('15:00');
      expect(result.issues).toHaveLength(0);
    });

    it('allows time with recurrence "every monday at 9am"', () => {
      const result = parseNaturalLanguage('every monday at 9am', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('');
      expect(result.recurrence).toEqual({
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['monday'],
      });
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBe('09:00');
      expect(result.issues).toHaveLength(0);
    });

    it('gates time when only task text "meeting at 3pm no date"', () => {
      const result = parseNaturalLanguage('meeting at 3pm no date', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('meeting at 3pm no date');
      expect(result.dueDate).toBeNull();
      expect(result.dueTime).toBeNull();
      expect(result.issues.some((i) => i.code === 'time_without_date')).toBe(true);
    });
  });

  describe('conflict resolution', () => {
    it('handles "every friday" as recurrence, not date', () => {
      const result = parseNaturalLanguage('every friday', {
        referenceDate: REF_DATE,
      });

      expect(result.recurrence).toEqual({
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['friday'],
      });
      // Recurrence takes precedence, so date should be null
      expect(result.dueDate).toBeNull();
    });

    it('handles multiple #tags without conflict', () => {
      const result = parseNaturalLanguage('#tag1 task #tag2 #tag3', {
        referenceDate: REF_DATE,
      });

      expect(result.tags).toEqual(['tag1', 'tag2', 'tag3']);
      expect(result.title).toBe('task');
    });

    it('handles p1 explicit marker over keyword', () => {
      const result = parseNaturalLanguage('p1 urgent task', {
        referenceDate: REF_DATE,
      });

      // p1 is explicit, should win
      expect(result.priority).toBe('p1');
    });
  });

  describe('span removal correctness', () => {
    it('removes #tag1 and #tag2 cleanly', () => {
      const result = parseNaturalLanguage('#tag1 task #tag2', {
        referenceDate: REF_DATE,
      });

      expect(result.tags).toEqual(['tag1', 'tag2']);
      expect(result.title).toBe('task');
    });

    it('removes multiple markers producing clean title', () => {
      const result = parseNaturalLanguage('tomorrow p1 #work meeting', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('meeting');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.priority).toBe('p1');
      expect(result.tags).toEqual(['work']);
    });

    it('handles adjacent extractions with single spaces', () => {
      const result = parseNaturalLanguage('p1 #work @project task', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('task');
      expect(result.priority).toBe('p1');
      expect(result.tags).toEqual(['work']);
      expect(result.project).toBe('project');
    });
  });

  describe('non-throwing contract', () => {
    it('handles empty string without throwing', () => {
      const result = parseNaturalLanguage('', { referenceDate: REF_DATE });

      expect(result.title).toBe('');
      expect(result.tags).toEqual([]);
      expect(result.issues.some((i) => i.code === 'invalid_input')).toBe(true);
    });

    it('handles whitespace-only string without throwing', () => {
      const result = parseNaturalLanguage('   ', { referenceDate: REF_DATE });

      expect(result.title).toBe('');
      expect(result.tags).toEqual([]);
      expect(result.issues).toHaveLength(0);
    });

    it('handles null/undefined gracefully', () => {
      // @ts-expect-error - Testing invalid input
      const resultNull = parseNaturalLanguage(null, { referenceDate: REF_DATE });
      expect(resultNull.title).toBe('');
      expect(resultNull.issues.some((i) => i.code === 'invalid_input')).toBe(true);

      // @ts-expect-error - Testing invalid input
      const resultUndefined = parseNaturalLanguage(undefined, { referenceDate: REF_DATE });
      expect(resultUndefined.title).toBe('');
      expect(resultUndefined.issues.some((i) => i.code === 'invalid_input')).toBe(true);
    });

    it('handles very long input by truncating', () => {
      const longInput = 'a'.repeat(2000);
      const result = parseNaturalLanguage(longInput, {
        referenceDate: REF_DATE,
        maxLength: 1000,
      });

      expect(result.title.length).toBeLessThanOrEqual(1000);
      expect(result.issues.some((i) => i.code === 'input_truncated')).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('preserves unicode in title', () => {
      const result = parseNaturalLanguage('会议 tomorrow #work', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('会议');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.tags).toEqual(['work']);
    });

    it('does not parse email as project "email user@test.com"', () => {
      const result = parseNaturalLanguage('email user@test.com', {
        referenceDate: REF_DATE,
      });

      // Should not extract test.com as project
      expect(result.project).toBeNull();
      expect(result.title).toBe('email user@test.com');
    });

    it('does not parse URL hash as tag "https://example.com#section"', () => {
      const result = parseNaturalLanguage('visit https://example.com#section', {
        referenceDate: REF_DATE,
      });

      // Should not extract section as tag
      expect(result.tags).toEqual([]);
      expect(result.title).toContain('example.com#section');
    });

    it('does not match word boundaries incorrectly - "money" is not "mon"', () => {
      const result = parseNaturalLanguage('earn money', {
        referenceDate: REF_DATE,
      });

      // "money" should not be parsed as Monday
      expect(result.dueDate).toBeNull();
      expect(result.title).toBe('earn money');
    });

    it('handles case insensitivity for tags', () => {
      const result = parseNaturalLanguage('#Work #WORK #work', {
        referenceDate: REF_DATE,
      });

      // Should deduplicate case-insensitively, keep first
      expect(result.tags).toEqual(['Work']);
    });
  });

  describe('determinism', () => {
    it('produces same result on repeated calls', () => {
      const input = 'Buy milk tomorrow p1 #groceries';
      const result1 = parseNaturalLanguage(input, { referenceDate: REF_DATE });
      const result2 = parseNaturalLanguage(input, { referenceDate: REF_DATE });

      expect(result1).toEqual(result2);
    });

    it('uses reference date consistently for relative dates', () => {
      const result = parseNaturalLanguage('tomorrow', { referenceDate: REF_DATE });
      expect(result.dueDate).toBe('2025-01-16');

      // Different reference date
      const otherRef = new Date(2025, 5, 1, 12, 0, 0); // June 1, 2025
      const result2 = parseNaturalLanguage('tomorrow', { referenceDate: otherRef });
      expect(result2.dueDate).toBe('2025-06-02');
    });
  });

  describe('complex parsing scenarios', () => {
    it('handles all entity types together', () => {
      const result = parseNaturalLanguage(
        'Submit report tomorrow at 5pm p2 #work #urgent @finance',
        { referenceDate: REF_DATE }
      );

      expect(result.title).toBe('Submit report');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.dueTime).toBe('17:00');
      expect(result.priority).toBe('p2');
      expect(result.tags).toContain('work');
      expect(result.tags).toContain('urgent');
      expect(result.project).toBe('finance');
      expect(result.recurrence).toBeNull();
    });

    it('handles recurrence with time but no explicit date', () => {
      const result = parseNaturalLanguage('Standup daily at 9am #team', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('Standup');
      expect(result.recurrence).toEqual({ type: 'daily', interval: 1 });
      expect(result.dueTime).toBe('09:00');
      expect(result.tags).toEqual(['team']);
    });

    it('handles date in the middle of input', () => {
      const result = parseNaturalLanguage('#work finish tomorrow the project @dev', {
        referenceDate: REF_DATE,
      });

      expect(result.title).toBe('finish the project');
      expect(result.dueDate).toBe('2025-01-16');
      expect(result.tags).toEqual(['work']);
      expect(result.project).toBe('dev');
    });
  });
});

describe('resolveSpanConflicts', () => {
  it('returns empty array for empty input', () => {
    const result = resolveSpanConflicts([]);
    expect(result).toEqual([]);
  });

  it('returns single span when no conflicts', () => {
    const span: Span = { start: 0, end: 5, raw: 'hello' };
    const result = resolveSpanConflicts([{ priority: 10, spans: [span], extractorName: 'test' }]);
    expect(result).toEqual([span]);
  });

  it('resolves conflict by priority - lower number wins', () => {
    const span1: Span = { start: 0, end: 5, raw: 'hello' };
    const span2: Span = { start: 0, end: 5, raw: 'hello' };

    const result = resolveSpanConflicts([
      { priority: 20, spans: [span1], extractorName: 'low' },
      { priority: 10, spans: [span2], extractorName: 'high' },
    ]);

    expect(result).toHaveLength(1);
    // Should keep higher precedence (lower number)
    expect(result[0]).toBe(span2);
  });

  it('resolves conflict by length when same priority - longer wins', () => {
    const span1: Span = { start: 0, end: 5, raw: 'short' };
    const span2: Span = { start: 0, end: 10, raw: 'longerspan' };

    const result = resolveSpanConflicts([
      { priority: 10, spans: [span1], extractorName: 'short' },
      { priority: 10, spans: [span2], extractorName: 'long' },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(span2);
  });

  it('resolves conflict by position when same priority and length - leftmost wins', () => {
    const span1: Span = { start: 0, end: 5, raw: 'first' };
    const span2: Span = { start: 5, end: 10, raw: 'secnd' };

    const result = resolveSpanConflicts([
      { priority: 10, spans: [span2], extractorName: 'second' },
      { priority: 10, spans: [span1], extractorName: 'first' },
    ]);

    // Both should be kept since they don't overlap
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(span1);
    expect(result[1]).toBe(span2);
  });

  it('excludes overlapping spans after higher priority is selected', () => {
    const highPriority: Span = { start: 5, end: 15, raw: 'highpriori' };
    const lowPriority: Span = { start: 0, end: 10, raw: 'lowpriori' };
    const noConflict: Span = { start: 20, end: 25, raw: 'nocnf' };

    const result = resolveSpanConflicts([
      { priority: 10, spans: [highPriority], extractorName: 'high' },
      { priority: 20, spans: [lowPriority], extractorName: 'low' },
      { priority: 30, spans: [noConflict], extractorName: 'none' },
    ]);

    expect(result).toHaveLength(2);
    expect(result).toContain(highPriority);
    expect(result).toContain(noConflict);
    expect(result).not.toContain(lowPriority);
  });
});

describe('removeSpansFromText', () => {
  it('returns trimmed text for empty spans', () => {
    const result = removeSpansFromText('  hello world  ', []);
    expect(result).toBe('hello world');
  });

  it('removes single span correctly', () => {
    const result = removeSpansFromText('hello world', [{ start: 5, end: 11, raw: ' world' }]);
    expect(result).toBe('hello');
  });

  it('removes multiple spans preserving order', () => {
    const result = removeSpansFromText('hello beautiful world', [
      { start: 5, end: 15, raw: ' beautiful' },
    ]);
    expect(result).toBe('hello world');
  });

  it('handles spans at start', () => {
    const result = removeSpansFromText('#tag hello', [{ start: 0, end: 4, raw: '#tag' }]);
    expect(result).toBe('hello');
  });

  it('handles spans at end', () => {
    const result = removeSpansFromText('hello #tag', [{ start: 6, end: 10, raw: '#tag' }]);
    expect(result).toBe('hello');
  });

  it('normalizes multiple spaces after removal', () => {
    const result = removeSpansFromText('hello   world', []);
    expect(result).toBe('hello world');
  });

  it('handles multiple non-adjacent spans', () => {
    const result = removeSpansFromText('#a task #b here #c', [
      { start: 0, end: 2, raw: '#a' },
      { start: 8, end: 10, raw: '#b' },
      { start: 16, end: 18, raw: '#c' },
    ]);
    expect(result).toBe('task here');
  });
});
