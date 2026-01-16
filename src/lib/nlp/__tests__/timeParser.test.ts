// src/lib/nlp/__tests__/timeParser.test.ts
import { describe, it, expect } from 'vitest';
import { parseTime, extractTimeSpan, removeSpans, NAMED_TIME_DEFAULTS } from '../timeParser';

describe('parseTime', () => {
  describe('12-hour format', () => {
    it('parses simple PM time - "at 3pm" → "15:00"', () => {
      const result = parseTime('at 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
      expect(result?.matched).toBe('at 3pm');
      expect(result?.matchSpan.start).toBe(0);
      expect(result?.matchSpan.end).toBe(6);
    });

    it('parses simple AM time - "at 9am" → "09:00"', () => {
      const result = parseTime('at 9am');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('09:00');
    });

    it('parses 12-hour with minutes - "at 3:30pm" → "15:30"', () => {
      const result = parseTime('at 3:30pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:30');
    });

    it('parses 12-hour with space before meridiem - "at 3 pm" → "15:00"', () => {
      const result = parseTime('at 3 pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('parses dotted meridiem - "at 3 p.m." → "15:00"', () => {
      const result = parseTime('at 3 p.m.');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('parses 12pm as noon - "at 12pm" → "12:00"', () => {
      const result = parseTime('at 12pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('12:00');
    });

    it('parses 12am as midnight - "at 12am" → "00:00"', () => {
      const result = parseTime('at 12am');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('00:00');
    });

    it('parses uppercase meridiem - "at 3PM" → "15:00"', () => {
      const result = parseTime('at 3PM');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('parses capitalized At - "At 3pm" → "15:00"', () => {
      const result = parseTime('At 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('parses with minutes and space - "at 11:30 am" → "11:30"', () => {
      const result = parseTime('at 11:30 am');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('11:30');
    });

    it('parses dotted am - "at 9 a.m." → "09:00"', () => {
      const result = parseTime('at 9 a.m.');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('09:00');
    });

    it('parses 1am correctly - "at 1am" → "01:00"', () => {
      const result = parseTime('at 1am');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('01:00');
    });

    it('parses 11pm correctly - "at 11pm" → "23:00"', () => {
      const result = parseTime('at 11pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('23:00');
    });
  });

  describe('24-hour format', () => {
    it('parses 24-hour afternoon - "at 15:00" → "15:00"', () => {
      const result = parseTime('at 15:00');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('parses 24-hour morning - "at 09:30" → "09:30"', () => {
      const result = parseTime('at 09:30');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('09:30');
    });

    it('parses 24-hour midnight - "at 00:00" → "00:00"', () => {
      const result = parseTime('at 00:00');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('00:00');
    });

    it('parses 24-hour single digit hour - "at 9:30" → "09:30"', () => {
      const result = parseTime('at 9:30');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('09:30');
    });

    it('parses 24-hour end of day - "at 23:59" → "23:59"', () => {
      const result = parseTime('at 23:59');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('23:59');
    });

    it('parses 24-hour with uppercase At - "At 14:00" → "14:00"', () => {
      const result = parseTime('At 14:00');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('14:00');
    });
  });

  describe('named times', () => {
    it('parses noon - "at noon" → "12:00"', () => {
      const result = parseTime('at noon');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('12:00');
    });

    it('parses midnight - "at midnight" → "00:00"', () => {
      const result = parseTime('at midnight');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('00:00');
    });

    it('parses morning - "at morning" → "09:00"', () => {
      const result = parseTime('at morning');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('09:00');
    });

    it('parses afternoon - "at afternoon" → "14:00"', () => {
      const result = parseTime('at afternoon');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('14:00');
    });

    it('parses evening - "at evening" → "18:00"', () => {
      const result = parseTime('at evening');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('18:00');
    });

    it('parses night - "at night" → "21:00"', () => {
      const result = parseTime('at night');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('21:00');
    });

    it('parses uppercase Noon - "at Noon" → "12:00"', () => {
      const result = parseTime('at Noon');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('12:00');
    });

    it('parses uppercase MIDNIGHT - "at MIDNIGHT" → "00:00"', () => {
      const result = parseTime('at MIDNIGHT');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('00:00');
    });
  });

  describe('span extraction', () => {
    it('extracts time from sentence - "Call mom at 3pm tomorrow"', () => {
      const result = parseTime('Call mom at 3pm tomorrow');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
      expect(result?.matched).toBe('at 3pm');
      expect(result?.matchSpan.start).toBe(9);
      expect(result?.matchSpan.end).toBe(15);
      expect(result?.matchSpan.raw).toBe('at 3pm');
    });

    it('span removal preserves formatting - "Meeting at 15:00!"', () => {
      const text = 'Meeting at 15:00!';
      const result = parseTime(text);
      expect(result).not.toBeNull();
      expect(result?.matchSpan.start).toBe(8);
      expect(result?.matchSpan.end).toBe(16);

      // Verify span removal preserves formatting
      const remaining = removeSpans(text, [result!.matchSpan]);
      expect(remaining).toBe('Meeting !');
    });

    it('returns null when no time present - "Buy groceries"', () => {
      const result = parseTime('Buy groceries');
      expect(result).toBeNull();
    });

    it('returns null for empty string', () => {
      const result = parseTime('');
      expect(result).toBeNull();
    });
  });

  describe('false positive prevention - word boundaries', () => {
    it('rejects "what 3pm" - no match due to word boundary', () => {
      const result = parseTime('what 3pm');
      expect(result).toBeNull();
    });

    it('rejects "chat 15:00" - no match due to word boundary', () => {
      const result = parseTime('chat 15:00');
      expect(result).toBeNull();
    });

    it('rejects "format 3:30pm" - no match due to word boundary', () => {
      const result = parseTime('format 3:30pm');
      expect(result).toBeNull();
    });

    it('rejects "stat noon" - no match due to word boundary', () => {
      const result = parseTime('stat noon');
      expect(result).toBeNull();
    });

    it('rejects "platform 9am" - no match due to word boundary', () => {
      const result = parseTime('platform 9am');
      expect(result).toBeNull();
    });

    it('rejects time without "at" prefix - "3pm" alone', () => {
      const result = parseTime('3pm');
      expect(result).toBeNull();
    });

    it('rejects time without "at" prefix - "15:00" alone', () => {
      const result = parseTime('15:00');
      expect(result).toBeNull();
    });

    it('matches "at" properly at word boundary - "meet at 3pm"', () => {
      const result = parseTime('meet at 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });
  });

  describe('earliest match selection', () => {
    it('mixed formats returns earliest - "at 15:00 and at 3pm"', () => {
      const result = parseTime('at 15:00 and at 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00'); // First occurrence
      expect(result?.matchSpan.start).toBe(0);
    });

    it('multiple times returns first - "at 3pm then at 5pm"', () => {
      const result = parseTime('at 3pm then at 5pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00'); // First occurrence
      expect(result?.matchSpan.start).toBe(0);
    });

    it('different patterns return earliest - "at noon then at 3pm"', () => {
      const result = parseTime('at noon then at 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('12:00'); // noon is first
      expect(result?.matchSpan.start).toBe(0);
    });

    it('earliest wins regardless of pattern type - "at 14:00 or at noon"', () => {
      const result = parseTime('at 14:00 or at noon');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('14:00'); // 24-hour is first
    });
  });

  describe('pattern overlap prevention', () => {
    it('12-hour not parsed as 24-hour - "at 3:30pm" returns "15:30" not "03:30"', () => {
      const result = parseTime('at 3:30pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:30');
    });

    it('24-hour without meridiem - "at 15:30" returns "15:30"', () => {
      const result = parseTime('at 15:30');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:30');
    });

    it('12-hour at same position beats 24-hour (pattern priority)', () => {
      // "at 3:00pm" should use 12-hour pattern, not 24-hour
      const result = parseTime('at 3:00pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });
  });

  describe('validation and edge cases', () => {
    it('rejects invalid hour 24-hour - "at 25:00" returns null', () => {
      const result = parseTime('at 25:00');
      expect(result).toBeNull();
    });

    it('rejects invalid hour 12-hour - "at 13pm" returns null', () => {
      const result = parseTime('at 13pm');
      expect(result).toBeNull();
    });

    it('rejects invalid minutes - "at 3:60pm" returns null', () => {
      const result = parseTime('at 3:60pm');
      expect(result).toBeNull();
    });

    it('rejects invalid 24-hour minutes - "at 15:99" returns null', () => {
      const result = parseTime('at 15:99');
      expect(result).toBeNull();
    });

    it('rejects 0 hour for 12-hour format - "at 0am"', () => {
      // 0 is not valid in 12-hour format (should be 12am)
      const result = parseTime('at 0am');
      expect(result).toBeNull();
    });

    it('handles extra whitespace - "at   3pm"', () => {
      // Extra whitespace should still match due to \s+
      const result = parseTime('at   3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });

    it('handles newline before time - "task\\nat 3pm"', () => {
      const result = parseTime('task\nat 3pm');
      expect(result).not.toBeNull();
      expect(result?.time).toBe('15:00');
    });
  });

  describe('named time defaults constant', () => {
    it('exports NAMED_TIME_DEFAULTS with correct values', () => {
      expect(NAMED_TIME_DEFAULTS.noon).toBe('12:00');
      expect(NAMED_TIME_DEFAULTS.midnight).toBe('00:00');
      expect(NAMED_TIME_DEFAULTS.morning).toBe('09:00');
      expect(NAMED_TIME_DEFAULTS.afternoon).toBe('14:00');
      expect(NAMED_TIME_DEFAULTS.evening).toBe('18:00');
      expect(NAMED_TIME_DEFAULTS.night).toBe('21:00');
    });
  });
});

describe('extractTimeSpan', () => {
  it('is an alias for parseTime', () => {
    const parseResult = parseTime('at 3pm');
    const extractResult = extractTimeSpan('at 3pm');
    expect(parseResult).toEqual(extractResult);
  });

  it('works with sentence input', () => {
    const result = extractTimeSpan('meeting at 2pm tomorrow');
    expect(result).not.toBeNull();
    expect(result?.time).toBe('14:00');
  });
});

describe('removeSpans', () => {
  it('removes single span from text', () => {
    const text = 'Meeting at 15:00!';
    const spans = [{ start: 8, end: 16, raw: 'at 15:00' }];
    const result = removeSpans(text, spans);
    expect(result).toBe('Meeting !');
  });

  it('removes multiple non-overlapping spans in correct order', () => {
    const text = 'Meeting at 3pm at office';
    // Remove "at 3pm " and "at office"
    const spans = [
      { start: 8, end: 14, raw: 'at 3pm' },
      { start: 15, end: 24, raw: 'at office' },
    ];
    const result = removeSpans(text, spans);
    expect(result).toBe('Meeting  ');
  });

  it('handles empty spans array', () => {
    const text = 'Hello world';
    const result = removeSpans(text, []);
    expect(result).toBe('Hello world');
  });

  it('handles spans at start of text', () => {
    const text = 'at 3pm do something';
    const spans = [{ start: 0, end: 6, raw: 'at 3pm' }];
    const result = removeSpans(text, spans);
    expect(result).toBe(' do something');
  });

  it('handles spans at end of text', () => {
    const text = 'do something at 3pm';
    const spans = [{ start: 13, end: 19, raw: 'at 3pm' }];
    const result = removeSpans(text, spans);
    expect(result).toBe('do something ');
  });

  it('applies removals in reverse order to preserve indices', () => {
    // This tests that spans are processed from end to start
    const text = 'first at 1pm second at 2pm third';
    const span1 = { start: 6, end: 12, raw: 'at 1pm' };
    const span2 = { start: 20, end: 26, raw: 'at 2pm' };

    // Regardless of order passed, should produce same result
    const result1 = removeSpans(text, [span1, span2]);
    const result2 = removeSpans(text, [span2, span1]);
    expect(result1).toBe(result2);
    expect(result1).toBe('first  second  third');
  });
});

describe('integration tests', () => {
  it('time extraction works with realistic task input', () => {
    const input = 'Call mom tomorrow at 3pm #personal';
    const result = parseTime(input);

    expect(result).not.toBeNull();
    expect(result?.time).toBe('15:00');
    expect(result?.matched).toBe('at 3pm');

    // Verify we can remove the time span
    const withoutTime = removeSpans(input, [result!.matchSpan]);
    expect(withoutTime).toBe('Call mom tomorrow  #personal');
  });

  it('handles multiple entity types in input', () => {
    const input = 'Meeting at 15:00 @work #meeting';
    const result = parseTime(input);

    expect(result).not.toBeNull();
    expect(result?.time).toBe('15:00');
    // Time extraction should not affect other entities
    expect(result?.matchSpan.raw).toBe('at 15:00');
  });

  it('time and date composition - both can be extracted from same input', () => {
    // This verifies that time parser can work alongside date parser
    const input = 'tomorrow at 3pm';

    // Extract time
    const timeResult = parseTime(input);
    expect(timeResult).not.toBeNull();
    expect(timeResult?.time).toBe('15:00');
    expect(timeResult?.matchSpan.start).toBe(9);
    expect(timeResult?.matchSpan.end).toBe(15);

    // The date portion "tomorrow" is at [0, 8)
    // The time portion "at 3pm" is at [9, 15)
    // These spans don't overlap, allowing independent extraction
  });
});
