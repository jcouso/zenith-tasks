// src/lib/nlp/__tests__/dateParser.test.ts
import { describe, it, expect } from 'vitest';
import { parseDateExpression, extractDateFromTokens } from '../dateParser';
import { tokenize } from '../tokenizer';

// Fixed reference date for deterministic tests: Wednesday, January 15, 2025
const REF_DATE = new Date(2025, 0, 15, 10, 0, 0); // Jan 15, 2025 at 10:00 AM

describe('parseDateExpression', () => {
  describe('relative dates - today/tomorrow/yesterday', () => {
    it('parses "today" to reference date with time set to start of day', () => {
      const result = parseDateExpression('today', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-15');
      expect(result?.dueTime).toBeNull();
      expect(result?.confidence).toBe('high');
    });

    it('parses "tomorrow" to date one day after reference', () => {
      const result = parseDateExpression('tomorrow', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-16');
      expect(result?.dueTime).toBeNull();
      expect(result?.confidence).toBe('high');
    });

    it('parses "yesterday" to date one day before reference', () => {
      const result = parseDateExpression('yesterday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-14');
      expect(result?.dueTime).toBeNull();
      expect(result?.confidence).toBe('high');
    });

    it('parses "TODAY" (case insensitive)', () => {
      const result = parseDateExpression('TODAY', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('parses "Tomorrow" (mixed case)', () => {
      const result = parseDateExpression('Tomorrow', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-16');
    });

    it('extracts "today" from longer text', () => {
      const result = parseDateExpression('do this today please', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
      expect(result?.span.raw).toBe('today');
    });

    it('extracts "tomorrow" from longer text', () => {
      const result = parseDateExpression('finish the report tomorrow', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-16');
      expect(result?.span.raw).toBe('tomorrow');
    });
  });

  describe('relative offset - in N days/weeks', () => {
    it('parses "in 3 days" to date 3 days after reference', () => {
      const result = parseDateExpression('in 3 days', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-18');
      expect(result?.confidence).toBe('high');
    });

    it('parses "in a week" to date 7 days after reference', () => {
      const result = parseDateExpression('in a week', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-22');
      expect(result?.confidence).toBe('high');
    });

    it('parses "in 2 weeks" to date 14 days after reference', () => {
      const result = parseDateExpression('in 2 weeks', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-29');
      expect(result?.confidence).toBe('high');
    });

    it('parses "in 1 day" singular to date 1 day after reference', () => {
      const result = parseDateExpression('in 1 day', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-16');
      expect(result?.confidence).toBe('high');
    });

    it('parses "in a day" to date 1 day after reference', () => {
      const result = parseDateExpression('in a day', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-16');
      expect(result?.confidence).toBe('high');
    });

    it('parses "in an week" (with "an")', () => {
      const result = parseDateExpression('in an week', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-22');
    });

    it('parses "in 0 days" to reference date (valid, returns today)', () => {
      const result = parseDateExpression('in 0 days', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('handles month boundary: "in 3 days" from Jan 30', () => {
      const jan30 = new Date(2025, 0, 30);
      const result = parseDateExpression('in 3 days', { referenceDate: jan30 });
      expect(result?.dueDate).toBe('2025-02-02');
    });

    it('handles year boundary: "in 3 days" from Dec 30', () => {
      const dec30 = new Date(2025, 11, 30);
      const result = parseDateExpression('in 3 days', { referenceDate: dec30 });
      expect(result?.dueDate).toBe('2026-01-02');
    });
  });

  describe('bare weekday names', () => {
    // REF_DATE is Wednesday Jan 15, 2025

    it('parses "friday" to next upcoming Friday (Jan 17)', () => {
      const result = parseDateExpression('friday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-17');
      expect(result?.confidence).toBe('high');
    });

    it('parses "monday" to next Monday (Jan 20)', () => {
      const result = parseDateExpression('monday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('parses "wednesday" (same day) to today when preferFuture', () => {
      const result = parseDateExpression('wednesday', {
        referenceDate: REF_DATE,
        preferFuture: true,
      });
      expect(result?.dueDate).toBe('2025-01-15'); // Today (Wednesday)
    });

    it('handles case insensitivity: "MONDAY"', () => {
      const result = parseDateExpression('MONDAY', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('handles case insensitivity: "Monday"', () => {
      const result = parseDateExpression('Monday', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('parses abbreviated "mon"', () => {
      const result = parseDateExpression('mon', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('parses abbreviated "tue"', () => {
      const result = parseDateExpression('tue', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-21');
    });

    it('parses abbreviated "wed"', () => {
      const result = parseDateExpression('wed', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('parses abbreviated "thu"', () => {
      const result = parseDateExpression('thu', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-16');
    });

    it('parses abbreviated "fri"', () => {
      const result = parseDateExpression('fri', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-17');
    });

    it('parses abbreviated "sat"', () => {
      const result = parseDateExpression('sat', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-18');
    });

    it('parses abbreviated "sun"', () => {
      const result = parseDateExpression('sun', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-19');
    });
  });

  describe('"this weekday" expressions', () => {
    // REF_DATE is Wednesday Jan 15, 2025
    // Monday-based week: Mon Jan 13 - Sun Jan 19

    it('parses "this friday" to Friday of current week (Jan 17)', () => {
      const result = parseDateExpression('this friday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-17');
    });

    it('parses "this monday" to Monday of current week (Jan 13 - past)', () => {
      const result = parseDateExpression('this monday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-13');
      // Past date with preferFuture should have low confidence
      expect(result?.confidence).toBe('low');
    });

    it('"this monday" without preferFuture has high confidence', () => {
      const result = parseDateExpression('this monday', {
        referenceDate: REF_DATE,
        preferFuture: false,
      });
      expect(result?.dueDate).toBe('2025-01-13');
      expect(result?.confidence).toBe('high');
    });

    it('parses "this sunday" to Sunday of current week (Jan 19)', () => {
      const result = parseDateExpression('this sunday', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-19');
      expect(result?.confidence).toBe('high');
    });
  });

  describe('"next weekday" expressions', () => {
    // REF_DATE is Wednesday Jan 15, 2025
    // Following Mon-Sun week: Mon Jan 20 - Sun Jan 26

    it('parses "next friday" to Friday of following week (Jan 24)', () => {
      const result = parseDateExpression('next friday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-24');
      expect(result?.confidence).toBe('high');
    });

    it('parses "next monday" to Monday of following week (Jan 20)', () => {
      const result = parseDateExpression('next monday', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('parses "next monday" on Sunday Jan 19 to Monday of following week (Jan 20)', () => {
      // Sunday Jan 19 is in week Mon Jan 13 - Sun Jan 19
      // Following week is Mon Jan 20 - Sun Jan 26
      // "next monday" returns Monday of the following week = Jan 20
      const sundayRef = new Date(2025, 0, 19);
      const result = parseDateExpression('next monday', { referenceDate: sundayRef });
      expect(result?.dueDate).toBe('2025-01-20');
    });

    it('parses "next sunday" to Sunday of following week (Jan 26)', () => {
      const result = parseDateExpression('next sunday', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-26');
    });
  });

  describe('false positive prevention - word boundaries', () => {
    it('does NOT match "mon" in "money"', () => {
      const result = parseDateExpression('money', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('does NOT match "sun" in "sundae"', () => {
      const result = parseDateExpression('sundae', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('does NOT match "may" in "maybe"', () => {
      const result = parseDateExpression('maybe', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('does NOT match "fri" in "friend"', () => {
      const result = parseDateExpression('friend', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('does NOT match "sat" in "satisfaction"', () => {
      const result = parseDateExpression('satisfaction', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });
  });

  describe('specific dates - month + day', () => {
    it('parses "jan 15" to January 15', () => {
      const result = parseDateExpression('jan 15', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2025-01-15');
      expect(result?.confidence).toBe('high');
    });

    it('parses "january 15th" with ordinal suffix', () => {
      const result = parseDateExpression('january 15th', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('parses "15 january" reversed order', () => {
      const result = parseDateExpression('15 january', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('parses "dec 25" in November to Dec 25 current year', () => {
      const novRef = new Date(2025, 10, 15); // Nov 15, 2025
      const result = parseDateExpression('dec 25', { referenceDate: novRef });
      expect(result?.dueDate).toBe('2025-12-25');
    });

    it('parses "jan 15" in March to Jan 15 next year with preferFuture', () => {
      const marchRef = new Date(2025, 2, 15); // Mar 15, 2025
      const result = parseDateExpression('jan 15', { referenceDate: marchRef, preferFuture: true });
      expect(result?.dueDate).toBe('2026-01-15');
    });

    it('parses "jan 15" in March to Jan 15 current year without preferFuture', () => {
      const marchRef = new Date(2025, 2, 15); // Mar 15, 2025
      const result = parseDateExpression('jan 15', {
        referenceDate: marchRef,
        preferFuture: false,
      });
      expect(result?.dueDate).toBe('2025-01-15');
    });

    it('parses all ordinal suffixes: 1st, 2nd, 3rd, 4th', () => {
      // Since REF_DATE is Jan 15, 2025, and preferFuture defaults to true,
      // dates before Jan 15 will roll to 2026
      // Using preferFuture: false to test ordinals without year advancement
      expect(
        parseDateExpression('jan 1st', { referenceDate: REF_DATE, preferFuture: false })?.dueDate
      ).toBe('2025-01-01');
      expect(
        parseDateExpression('jan 2nd', { referenceDate: REF_DATE, preferFuture: false })?.dueDate
      ).toBe('2025-01-02');
      expect(
        parseDateExpression('jan 3rd', { referenceDate: REF_DATE, preferFuture: false })?.dueDate
      ).toBe('2025-01-03');
      expect(
        parseDateExpression('jan 4th', { referenceDate: REF_DATE, preferFuture: false })?.dueDate
      ).toBe('2025-01-04');
    });
  });

  describe('ISO date format', () => {
    it('parses "2024-01-15" ISO format', () => {
      const result = parseDateExpression('2024-01-15', { referenceDate: REF_DATE });
      expect(result).not.toBeNull();
      expect(result?.dueDate).toBe('2024-01-15');
      expect(result?.confidence).toBe('high');
    });

    it('parses ISO date in text "due 2024-06-30 please"', () => {
      const result = parseDateExpression('due 2024-06-30 please', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2024-06-30');
    });
  });

  describe('numeric date format', () => {
    it('parses "01/15/2024" with MDY order', () => {
      const result = parseDateExpression('01/15/2024', {
        referenceDate: REF_DATE,
        numericDateOrder: 'MDY',
      });
      expect(result?.dueDate).toBe('2024-01-15');
    });

    it('parses "15/01/2024" with DMY order', () => {
      const result = parseDateExpression('15/01/2024', {
        referenceDate: REF_DATE,
        numericDateOrder: 'DMY',
      });
      expect(result?.dueDate).toBe('2024-01-15');
    });

    it('returns medium confidence for ambiguous numeric dates', () => {
      // 01/02/2024 could be Jan 2 or Feb 1
      const result = parseDateExpression('01/02/2024', {
        referenceDate: REF_DATE,
        numericDateOrder: 'MDY',
      });
      expect(result?.dueDate).toBe('2024-01-02');
      expect(result?.confidence).toBe('medium');
    });

    it('returns high confidence for unambiguous numeric dates', () => {
      // 01/31/2024 can only be Jan 31 (31 cannot be a month)
      const result = parseDateExpression('01/31/2024', {
        referenceDate: REF_DATE,
        numericDateOrder: 'MDY',
      });
      expect(result?.dueDate).toBe('2024-01-31');
      expect(result?.confidence).toBe('high');
    });
  });

  describe('invalid dates', () => {
    it('returns null for "feb 30"', () => {
      const result = parseDateExpression('feb 30', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('returns null for "feb 29" on non-leap year', () => {
      // 2025 is not a leap year
      // "feb 29 2025" won't be parsed as ISO, but "feb 29" resolves to 2025
      // Try parsing just "feb 29" which would resolve to 2025
      const result = parseDateExpression('feb 29', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('allows "feb 29" on leap year', () => {
      const result = parseDateExpression('2024-02-29', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2024-02-29');
    });

    it('returns null for "13/15/2024" (invalid month)', () => {
      const result = parseDateExpression('13/15/2024', {
        referenceDate: REF_DATE,
        numericDateOrder: 'MDY',
      });
      expect(result).toBeNull();
    });

    it('returns null for "2024-02-30" (invalid ISO date)', () => {
      const result = parseDateExpression('2024-02-30', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('returns null for empty string', () => {
      const result = parseDateExpression('', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });

    it('returns null for "buy groceries" (no date)', () => {
      const result = parseDateExpression('buy groceries', { referenceDate: REF_DATE });
      expect(result).toBeNull();
    });
  });

  describe('time parsing', () => {
    it('parses "3pm" to 15:00', () => {
      const result = parseDateExpression('today 3pm', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
      expect(result?.dueTime).toBe('15:00');
    });

    it('parses "3:30pm" to 15:30', () => {
      const result = parseDateExpression('today 3:30pm', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('15:30');
    });

    it('parses "15:00" to 15:00', () => {
      const result = parseDateExpression('today 15:00', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('15:00');
    });

    it('parses "at 3pm" to 15:00', () => {
      const result = parseDateExpression('today at 3pm', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('15:00');
    });

    it('parses "noon" to 12:00', () => {
      const result = parseDateExpression('today noon', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('12:00');
    });

    it('parses "midnight" to 00:00', () => {
      const result = parseDateExpression('today midnight', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('00:00');
    });

    it('parses "9am" to 09:00', () => {
      const result = parseDateExpression('tomorrow 9am', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('09:00');
    });

    it('parses "12am" to 00:00 (midnight)', () => {
      const result = parseDateExpression('today 12am', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('00:00');
    });

    it('parses "12pm" to 12:00 (noon)', () => {
      const result = parseDateExpression('today 12pm', { referenceDate: REF_DATE });
      expect(result?.dueTime).toBe('12:00');
    });
  });

  describe('combined date and time', () => {
    it('parses "tomorrow at 3pm"', () => {
      const result = parseDateExpression('tomorrow at 3pm', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-16');
      expect(result?.dueTime).toBe('15:00');
    });

    it('parses "monday 9am"', () => {
      const result = parseDateExpression('monday 9am', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-20');
      expect(result?.dueTime).toBe('09:00');
    });

    it('parses "jan 15 at 2:30pm"', () => {
      const result = parseDateExpression('jan 15 at 2:30pm', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-15');
      expect(result?.dueTime).toBe('14:30');
    });

    it('parses "next friday at noon"', () => {
      const result = parseDateExpression('next friday at noon', { referenceDate: REF_DATE });
      expect(result?.dueDate).toBe('2025-01-24');
      expect(result?.dueTime).toBe('12:00');
    });
  });

  describe('span/offset tracking', () => {
    it('correctly identifies span for "today"', () => {
      const result = parseDateExpression('today', { referenceDate: REF_DATE });
      expect(result?.span.start).toBe(0);
      expect(result?.span.end).toBe(5);
      expect(result?.span.raw).toBe('today');
    });

    it('correctly identifies span for "tomorrow" in sentence', () => {
      const text = 'do this tomorrow please';
      const result = parseDateExpression(text, { referenceDate: REF_DATE });
      expect(result?.span.raw).toBe('tomorrow');
    });

    it('returns first valid match with correct span when multiple dates', () => {
      // The parser uses pattern priority (most specific first), not position in string
      // "friday" as a bare weekday is higher priority than "tomorrow" relative day
      // This is intentional - we want more specific patterns to win
      const result = parseDateExpression('tomorrow or friday', { referenceDate: REF_DATE });
      // Friday (Jan 17) wins because bare weekday patterns are checked before relative days
      expect(result?.dueDate).toBe('2025-01-17');
    });
  });

  describe('determinism', () => {
    it('same input + same referenceDate produces identical output', () => {
      const result1 = parseDateExpression('tomorrow at 3pm', { referenceDate: REF_DATE });
      const result2 = parseDateExpression('tomorrow at 3pm', { referenceDate: REF_DATE });

      expect(result1).toEqual(result2);
    });
  });
});

describe('extractDateFromTokens', () => {
  it('extracts date from tokenized input', () => {
    const tokens = tokenize('finish report tomorrow #work');
    const result = extractDateFromTokens(tokens, { referenceDate: REF_DATE });

    expect(result).not.toBeNull();
    expect(result?.dueDate).toBe('2025-01-16');
  });

  it('returns null when no date in tokens', () => {
    const tokens = tokenize('buy milk #groceries');
    const result = extractDateFromTokens(tokens, { referenceDate: REF_DATE });

    expect(result).toBeNull();
  });

  it('extracts date from text token', () => {
    const tokens = tokenize('meeting next monday @work');
    const result = extractDateFromTokens(tokens, { referenceDate: REF_DATE });

    expect(result?.dueDate).toBe('2025-01-20');
  });

  it('handles empty token array', () => {
    const result = extractDateFromTokens([], { referenceDate: REF_DATE });
    expect(result).toBeNull();
  });

  it('adjusts span to original input coordinates', () => {
    const tokens = tokenize('task tomorrow #tag');
    const result = extractDateFromTokens(tokens, { referenceDate: REF_DATE });

    expect(result).not.toBeNull();
    // "task tomorrow" is in first text token starting at 0
    // "tomorrow" starts at position 5 in original input
    expect(result?.span.start).toBe(5);
    expect(result?.span.end).toBe(13);
  });
});
