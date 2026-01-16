// src/lib/nlp/__tests__/recurrenceParser.test.ts

import { describe, it, expect } from 'vitest';
import { parseRecurrence, extractRecurrence } from '../recurrenceParser';

describe('recurrenceParser', () => {
  // ============================================================================
  // Daily Pattern Tests
  // ============================================================================
  describe('daily patterns', () => {
    it('parses "every day" - returns daily rule with interval 1', () => {
      const result = parseRecurrence('every day');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(1);
      }
    });

    it('parses "daily" - returns daily rule with interval 1', () => {
      const result = parseRecurrence('daily');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(1);
      }
    });

    it('parses "every 3 days" - returns daily rule with interval 3', () => {
      const result = parseRecurrence('every 3 days');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(3);
      }
    });

    it('parses "every other day" - returns daily rule with interval 2', () => {
      const result = parseRecurrence('every other day');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(2);
      }
    });

    it('parses "every 1 day" - handles singular form correctly', () => {
      const result = parseRecurrence('every 1 day');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(1);
      }
    });

    it('parses "everyday" (no space) - returns daily rule', () => {
      const result = parseRecurrence('everyday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
      if (result!.rule.type === 'daily') {
        expect(result!.rule.interval).toBe(1);
      }
    });

    it('returns null for "every 0 days" (invalid interval)', () => {
      const result = parseRecurrence('every 0 days');
      expect(result).toBeNull();
    });

    it('returns null for negative intervals', () => {
      const result = parseRecurrence('every -1 days');
      expect(result).toBeNull();
    });
  });

  // ============================================================================
  // Weekly Pattern Tests
  // ============================================================================
  describe('weekly patterns', () => {
    it('parses "weekly" - returns weekly rule with interval 1 and empty daysOfWeek', () => {
      const result = parseRecurrence('weekly');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.daysOfWeek).toEqual([]);
      }
    });

    it('parses "every week" - returns weekly rule', () => {
      const result = parseRecurrence('every week');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.daysOfWeek).toEqual([]);
      }
    });

    it('parses "weekly on monday" - returns weekly rule with monday', () => {
      const result = parseRecurrence('weekly on monday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.daysOfWeek).toContain('monday');
      }
    });

    it('parses "every monday" - returns weekly rule with monday', () => {
      const result = parseRecurrence('every monday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.daysOfWeek).toEqual(['monday']);
      }
    });

    it('parses "every mon, wed, fri" - returns weekly rule with three days', () => {
      const result = parseRecurrence('every mon, wed, fri');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.daysOfWeek).toEqual(['monday', 'wednesday', 'friday']);
      }
    });

    it('parses "every tuesday and thursday" - returns weekly rule with two days', () => {
      const result = parseRecurrence('every tuesday and thursday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(1);
        // Days should be sorted by canonical order
        expect(result!.rule.daysOfWeek).toEqual(['tuesday', 'thursday']);
      }
    });

    it('parses "every other week" - returns weekly rule with interval 2', () => {
      const result = parseRecurrence('every other week');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(2);
        expect(result!.rule.daysOfWeek).toEqual([]);
      }
    });

    it('parses "every 2 weeks" - returns weekly rule with interval 2', () => {
      const result = parseRecurrence('every 2 weeks');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(2);
        expect(result!.rule.daysOfWeek).toEqual([]);
      }
    });

    it('parses "every 2 weeks on monday" - returns weekly rule with interval 2 and monday', () => {
      const result = parseRecurrence('every 2 weeks on monday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(2);
        expect(result!.rule.daysOfWeek).toContain('monday');
      }
    });

    it('returns null for "every funday" (invalid day name)', () => {
      const result = parseRecurrence('every funday');
      expect(result).toBeNull();
    });

    it('parses abbreviated day names correctly', () => {
      const result = parseRecurrence('every sat');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.daysOfWeek).toEqual(['saturday']);
      }
    });

    it('deduplicates repeated days', () => {
      const result = parseRecurrence('every mon, monday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.daysOfWeek).toEqual(['monday']);
      }
    });

    it('sorts days in canonical order', () => {
      const result = parseRecurrence('every fri, mon, wed');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.daysOfWeek).toEqual(['monday', 'wednesday', 'friday']);
      }
    });
  });

  // ============================================================================
  // Monthly Pattern Tests
  // ============================================================================
  describe('monthly patterns', () => {
    it('parses "monthly" - returns monthly-date rule with dayOfMonth 1', () => {
      const result = parseRecurrence('monthly');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.dayOfMonth).toBe(1);
      }
    });

    it('parses "every month" - returns monthly-date rule', () => {
      const result = parseRecurrence('every month');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.dayOfMonth).toBe(1);
      }
    });

    it('parses "monthly on the 15th" - returns monthly-date with dayOfMonth 15', () => {
      const result = parseRecurrence('monthly on the 15th');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.dayOfMonth).toBe(15);
      }
    });

    it('parses "monthly on the 1st" - returns monthly-date with dayOfMonth 1', () => {
      const result = parseRecurrence('monthly on the 1st');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.dayOfMonth).toBe(1);
      }
    });

    it('parses "monthly on the last day" - returns monthly-date with dayOfMonth "last"', () => {
      const result = parseRecurrence('monthly on the last day');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.dayOfMonth).toBe('last');
      }
    });

    it('parses "monthly on the first monday" - returns monthly-weekday rule', () => {
      const result = parseRecurrence('monthly on the first monday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-weekday');
      if (result!.rule.type === 'monthly-weekday') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.weekOrdinal).toBe('first');
        expect(result!.rule.dayOfWeek).toBe('monday');
      }
    });

    it('parses "monthly on the last friday" - returns monthly-weekday rule', () => {
      const result = parseRecurrence('monthly on the last friday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-weekday');
      if (result!.rule.type === 'monthly-weekday') {
        expect(result!.rule.interval).toBe(1);
        expect(result!.rule.weekOrdinal).toBe('last');
        expect(result!.rule.dayOfWeek).toBe('friday');
      }
    });

    it('parses "monthly on the 2nd tuesday" - returns monthly-weekday rule', () => {
      const result = parseRecurrence('monthly on the 2nd tuesday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-weekday');
      if (result!.rule.type === 'monthly-weekday') {
        expect(result!.rule.weekOrdinal).toBe('second');
        expect(result!.rule.dayOfWeek).toBe('tuesday');
      }
    });

    it('parses "monthly on the 3rd wednesday" - returns monthly-weekday rule', () => {
      const result = parseRecurrence('monthly on the 3rd wednesday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-weekday');
      if (result!.rule.type === 'monthly-weekday') {
        expect(result!.rule.weekOrdinal).toBe('third');
        expect(result!.rule.dayOfWeek).toBe('wednesday');
      }
    });

    it('parses "monthly on the 4th thursday" - returns monthly-weekday rule', () => {
      const result = parseRecurrence('monthly on the 4th thursday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-weekday');
      if (result!.rule.type === 'monthly-weekday') {
        expect(result!.rule.weekOrdinal).toBe('fourth');
        expect(result!.rule.dayOfWeek).toBe('thursday');
      }
    });

    it('parses "every 3 months" - returns monthly-date with interval 3', () => {
      const result = parseRecurrence('every 3 months');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.interval).toBe(3);
        expect(result!.rule.dayOfMonth).toBe(1);
      }
    });

    it('returns null for "monthly on the 32nd" (invalid day)', () => {
      const result = parseRecurrence('monthly on the 32nd');
      expect(result).toBeNull();
    });

    it('returns null for "monthly on the 0th" (invalid day)', () => {
      const result = parseRecurrence('monthly on the 0th');
      expect(result).toBeNull();
    });

    it('parses day with various suffixes (st, nd, rd, th)', () => {
      expect(parseRecurrence('monthly on the 2nd')!.rule).toMatchObject({
        type: 'monthly-date',
        dayOfMonth: 2,
      });
      expect(parseRecurrence('monthly on the 3rd')!.rule).toMatchObject({
        type: 'monthly-date',
        dayOfMonth: 3,
      });
      expect(parseRecurrence('monthly on the 21st')!.rule).toMatchObject({
        type: 'monthly-date',
        dayOfMonth: 21,
      });
      expect(parseRecurrence('monthly on the 25th')!.rule).toMatchObject({
        type: 'monthly-date',
        dayOfMonth: 25,
      });
    });
  });

  // ============================================================================
  // Extraction / Embedded Tests
  // ============================================================================
  describe('extraction from embedded text', () => {
    it('extracts "Weekly report every friday" - finds weekly rule with friday', () => {
      const result = extractRecurrence('Weekly report every friday');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.daysOfWeek).toEqual(['friday']);
      }
    });

    it('extracts "Call mom daily" - finds daily rule', () => {
      const result = extractRecurrence('Call mom daily');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
    });

    it('extracts "Submit report monthly on the 1st" - finds monthly-date rule', () => {
      const result = extractRecurrence('Submit report monthly on the 1st');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('monthly-date');
      if (result!.rule.type === 'monthly-date') {
        expect(result!.rule.dayOfMonth).toBe(1);
      }
    });

    it('returns null for "Buy milk tomorrow" (no recurrence)', () => {
      const result = extractRecurrence('Buy milk tomorrow');
      expect(result).toBeNull();
    });

    it('extracts recurrence from middle of text', () => {
      const result = extractRecurrence('My task every 2 weeks on monday due soon');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.interval).toBe(2);
        expect(result!.rule.daysOfWeek).toContain('monday');
      }
    });
  });

  // ============================================================================
  // Span Tests
  // ============================================================================
  describe('span information', () => {
    it('provides correct span for simple pattern', () => {
      const result = parseRecurrence('daily');
      expect(result).not.toBeNull();
      expect(result!.span.start).toBe(0);
      expect(result!.span.end).toBe(5);
      expect(result!.span.raw).toBe('daily');
    });

    it('provides correct span for embedded pattern', () => {
      const result = extractRecurrence('Task daily reminder');
      expect(result).not.toBeNull();
      expect(result!.span.raw.toLowerCase()).toBe('daily');
    });

    it('provides span with raw text preserved from original', () => {
      const result = extractRecurrence('Every Day');
      expect(result).not.toBeNull();
      // Raw should preserve original case
      expect(result!.span.raw.toLowerCase()).toBe('every day');
    });
  });

  // ============================================================================
  // Edge Cases
  // ============================================================================
  describe('edge cases', () => {
    it('returns null for empty string', () => {
      expect(parseRecurrence('')).toBeNull();
    });

    it('returns null for whitespace only', () => {
      expect(parseRecurrence('   ')).toBeNull();
    });

    it('returns null for unrecognized text', () => {
      expect(parseRecurrence('whenever I feel like it')).toBeNull();
    });

    it('handles case insensitivity - "EVERY DAY"', () => {
      const result = parseRecurrence('EVERY DAY');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
    });

    it('handles extra whitespace - "every    day"', () => {
      const result = parseRecurrence('every    day');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
    });

    it('handles trailing punctuation - "every day."', () => {
      const result = parseRecurrence('every day.');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
    });

    it('handles multiple trailing punctuation - "every day!!!"', () => {
      const result = parseRecurrence('every day!!!');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('daily');
    });

    it('returns null for "every other thing" (not a valid pattern)', () => {
      const result = parseRecurrence('every other thing');
      expect(result).toBeNull();
    });

    it('handles mixed case day names', () => {
      const result = parseRecurrence('every MoNdAy');
      expect(result).not.toBeNull();
      expect(result!.rule.type).toBe('weekly');
      if (result!.rule.type === 'weekly') {
        expect(result!.rule.daysOfWeek).toEqual(['monday']);
      }
    });
  });

  // ============================================================================
  // Negative Tests (Ensure No False Positives)
  // ============================================================================
  describe('no false positives', () => {
    it('does not parse arbitrary text as recurrence', () => {
      expect(parseRecurrence('five words that exist')).toBeNull();
      expect(parseRecurrence('hello world')).toBeNull();
      expect(parseRecurrence('something else entirely')).toBeNull();
    });

    it('does not parse partial matches', () => {
      // "daily" within "medaily" shouldn't match
      const result = parseRecurrence('medaily');
      expect(result).toBeNull();
    });

    it('does not confuse date expressions with recurrence', () => {
      expect(parseRecurrence('tomorrow')).toBeNull();
      expect(parseRecurrence('next monday')).toBeNull();
      expect(parseRecurrence('in 3 days')).toBeNull();
    });
  });

  // ============================================================================
  // Integration with parseRecurrence alias
  // ============================================================================
  describe('parseRecurrence function', () => {
    it('is an alias for extractRecurrence', () => {
      const input = 'every monday';
      const result1 = parseRecurrence(input);
      const result2 = extractRecurrence(input);

      expect(result1).not.toBeNull();
      expect(result2).not.toBeNull();
      expect(result1!.rule).toEqual(result2!.rule);
    });
  });
});
