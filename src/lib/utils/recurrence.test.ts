// src/lib/utils/recurrence.test.ts

import { describe, it, expect } from 'vitest';
import { getNextOccurrence, validateRecurrenceRule, describeRecurrence } from './recurrence';
import type {
  DailyRecurrence,
  WeeklyRecurrence,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  CustomRecurrence,
} from '@/types/recurrence';

// ============================================================================
// Daily Recurrence Tests
// ============================================================================

describe('Daily Recurrence', () => {
  describe('daily-simple', () => {
    it('every day recurrence returns next day', () => {
      const rule: DailyRecurrence = { type: 'daily', interval: 1 };

      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-01-16');
      expect(getNextOccurrence(rule, '2025-01-01')).toBe('2025-01-02');
      expect(getNextOccurrence(rule, '2025-12-31')).toBe('2026-01-01');
    });
  });

  describe('daily-interval', () => {
    it('every N days recurrence adds correct interval', () => {
      const rule2: DailyRecurrence = { type: 'daily', interval: 2 };
      expect(getNextOccurrence(rule2, '2025-01-15')).toBe('2025-01-17');

      const rule3: DailyRecurrence = { type: 'daily', interval: 3 };
      expect(getNextOccurrence(rule3, '2025-01-15')).toBe('2025-01-18');

      const rule7: DailyRecurrence = { type: 'daily', interval: 7 };
      expect(getNextOccurrence(rule7, '2025-01-15')).toBe('2025-01-22');

      const rule30: DailyRecurrence = { type: 'daily', interval: 30 };
      expect(getNextOccurrence(rule30, '2025-01-15')).toBe('2025-02-14');
    });
  });

  describe('daily-month-boundary', () => {
    it('daily recurrence crossing month boundary', () => {
      const rule: DailyRecurrence = { type: 'daily', interval: 1 };

      // Jan 31 -> Feb 1
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-02-01');

      // Feb 28 (non-leap year) -> Mar 1
      expect(getNextOccurrence(rule, '2025-02-28')).toBe('2025-03-01');

      // Apr 30 -> May 1
      expect(getNextOccurrence(rule, '2025-04-30')).toBe('2025-05-01');

      // Interval crossing month boundary
      const rule5: DailyRecurrence = { type: 'daily', interval: 5 };
      expect(getNextOccurrence(rule5, '2025-01-29')).toBe('2025-02-03');
    });
  });

  describe('daily-year-boundary', () => {
    it('daily recurrence crossing year boundary', () => {
      const rule: DailyRecurrence = { type: 'daily', interval: 1 };

      // Dec 31 -> Jan 1
      expect(getNextOccurrence(rule, '2025-12-31')).toBe('2026-01-01');
      expect(getNextOccurrence(rule, '2024-12-31')).toBe('2025-01-01');

      // Interval crossing year boundary
      const rule5: DailyRecurrence = { type: 'daily', interval: 5 };
      expect(getNextOccurrence(rule5, '2025-12-29')).toBe('2026-01-03');
    });
  });

  describe('daily-leap-year', () => {
    it('daily recurrence around Feb 28/29 in leap year', () => {
      const rule: DailyRecurrence = { type: 'daily', interval: 1 };

      // Leap year (2024): Feb 28 -> Feb 29
      expect(getNextOccurrence(rule, '2024-02-28')).toBe('2024-02-29');

      // Leap year (2024): Feb 29 -> Mar 1
      expect(getNextOccurrence(rule, '2024-02-29')).toBe('2024-03-01');

      // Non-leap year (2025): Feb 28 -> Mar 1
      expect(getNextOccurrence(rule, '2025-02-28')).toBe('2025-03-01');

      // Interval around leap day
      const rule3: DailyRecurrence = { type: 'daily', interval: 3 };
      expect(getNextOccurrence(rule3, '2024-02-27')).toBe('2024-03-01'); // Feb 27 + 3 = Mar 1 (crossing Feb 29)
    });
  });

  it('throws error for invalid date format', () => {
    const rule: DailyRecurrence = { type: 'daily', interval: 1 };

    expect(() => getNextOccurrence(rule, 'invalid')).toThrow('Invalid date format');
    expect(() => getNextOccurrence(rule, '01-15-2025')).toThrow('Invalid date format');
    expect(() => getNextOccurrence(rule, '')).toThrow('Invalid date format');
  });
});

// ============================================================================
// Weekly Recurrence Tests
// ============================================================================

describe('Weekly Recurrence', () => {
  describe('single day', () => {
    it('returns next occurrence of single day in same week', () => {
      // Wednesday Jan 15, 2025 - finding next Friday
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['friday'] };
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-01-17'); // Friday
    });

    it('returns next occurrence of single day in next week', () => {
      // Wednesday Jan 15, 2025 - finding next Monday (must go to next week)
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-01-20'); // Next Monday
    });

    it('returns next week occurrence when fromDate is on the valid day', () => {
      // Monday Jan 20, 2025 - finding next Monday (strictly after)
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
      expect(getNextOccurrence(rule, '2025-01-20')).toBe('2025-01-27'); // Next Monday, not same day
    });
  });

  describe('multiple days', () => {
    it('returns earliest valid day in current week', () => {
      // Wednesday Jan 15, 2025 - Mon, Wed, Fri -> next is Friday (Wed is today)
      const rule: WeeklyRecurrence = {
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['monday', 'wednesday', 'friday'],
      };
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-01-17'); // Friday
    });

    it('rolls to next week when all days have passed', () => {
      // Saturday Jan 18, 2025 - Mon, Wed, Fri -> next is Monday Jan 20
      const rule: WeeklyRecurrence = {
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['monday', 'wednesday', 'friday'],
      };
      expect(getNextOccurrence(rule, '2025-01-18')).toBe('2025-01-20'); // Monday
    });

    it('handles weekend days correctly', () => {
      // Thursday Jan 16, 2025 - Sat, Sun -> next is Saturday Jan 18
      const rule: WeeklyRecurrence = {
        type: 'weekly',
        interval: 1,
        daysOfWeek: ['saturday', 'sunday'],
      };
      expect(getNextOccurrence(rule, '2025-01-16')).toBe('2025-01-18'); // Saturday
    });
  });

  describe('interval greater than 1', () => {
    it('skips correct number of weeks when rolling over', () => {
      // Saturday Jan 18, 2025 - Monday only, interval 2
      // All days passed this week, so: advance to next Sunday + (2-1)*7 + Monday(1)
      // Next Sunday is Jan 19, then skip 1 week = Jan 26 (Sunday), then Monday = Jan 27
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 2, daysOfWeek: ['monday'] };
      expect(getNextOccurrence(rule, '2025-01-18')).toBe('2025-01-27');
    });

    it('returns same week day when still available regardless of interval', () => {
      // Monday Jan 20, 2025 - Friday, interval 2
      // Friday is still in current week, so return this Friday Jan 24
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 2, daysOfWeek: ['friday'] };
      expect(getNextOccurrence(rule, '2025-01-20')).toBe('2025-01-24');
    });

    it('handles interval 3 with multiple days', () => {
      // Saturday Jan 18, 2025 - Tue, Thu, interval 3
      // Roll to next week cycle: Jan 19 (Sunday) + 2*7 = Feb 2 (Sunday) + Tuesday(2) = Feb 4
      const rule: WeeklyRecurrence = {
        type: 'weekly',
        interval: 3,
        daysOfWeek: ['tuesday', 'thursday'],
      };
      expect(getNextOccurrence(rule, '2025-01-18')).toBe('2025-02-04');
    });
  });

  describe('month boundary', () => {
    it('handles weekly recurrence crossing month boundary', () => {
      // Friday Jan 31, 2025 - Monday only, interval 1
      const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-02-03');
    });
  });

  it('throws error for empty daysOfWeek', () => {
    const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: [] };
    expect(() => getNextOccurrence(rule, '2025-01-15')).toThrow(
      'Weekly recurrence must have at least one day specified'
    );
  });

  it('throws error for invalid date format', () => {
    const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
    expect(() => getNextOccurrence(rule, 'invalid')).toThrow('Invalid date format');
  });
});

// ============================================================================
// Monthly By-Date Recurrence Tests
// ============================================================================

describe('Monthly By-Date Recurrence', () => {
  describe('specific day', () => {
    it('returns the specified day in the next month interval', () => {
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 15 };
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-02-15');
      // Note: fromDate day doesn't matter, the rule's dayOfMonth is used
      expect(getNextOccurrence(rule, '2025-01-10')).toBe('2025-02-15');
    });

    it('returns the specified day regardless of fromDate day', () => {
      const rule10: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 10 };
      expect(getNextOccurrence(rule10, '2025-01-15')).toBe('2025-02-10');
      expect(getNextOccurrence(rule10, '2025-01-05')).toBe('2025-02-10');
    });

    it('handles interval greater than 1', () => {
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 2, dayOfMonth: 15 };
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-03-15');

      const rule3: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 3, dayOfMonth: 1 };
      expect(getNextOccurrence(rule3, '2025-01-01')).toBe('2025-04-01');
    });

    it('handles year boundary', () => {
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 15 };
      expect(getNextOccurrence(rule, '2025-12-15')).toBe('2026-01-15');
    });
  });

  describe('day overflow (31st in shorter months)', () => {
    it('clamps to last day when dayOfMonth exceeds days in target month', () => {
      // 31st in months with 30 days
      const rule31: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 31 };
      expect(getNextOccurrence(rule31, '2025-01-31')).toBe('2025-02-28'); // Feb has 28 days in 2025
      expect(getNextOccurrence(rule31, '2025-03-31')).toBe('2025-04-30'); // Apr has 30 days

      // 30th in February
      const rule30: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 30 };
      expect(getNextOccurrence(rule30, '2025-01-30')).toBe('2025-02-28');
    });

    it('handles 31st going to February in leap year', () => {
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 31 };
      expect(getNextOccurrence(rule, '2024-01-31')).toBe('2024-02-29'); // Leap year
    });
  });

  describe('last day of month', () => {
    it('returns last day of target month', () => {
      const rule: MonthlyByDateRecurrence = {
        type: 'monthly-date',
        interval: 1,
        dayOfMonth: 'last',
      };

      // Jan 31 -> Feb 28
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-02-28');

      // Jan 15 -> Feb 28 (last day of Feb)
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-02-28');

      // Feb 28 -> Mar 31
      expect(getNextOccurrence(rule, '2025-02-28')).toBe('2025-03-31');

      // Apr 30 -> May 31
      expect(getNextOccurrence(rule, '2025-04-30')).toBe('2025-05-31');
    });

    it('handles last day in leap year', () => {
      const rule: MonthlyByDateRecurrence = {
        type: 'monthly-date',
        interval: 1,
        dayOfMonth: 'last',
      };
      expect(getNextOccurrence(rule, '2024-01-31')).toBe('2024-02-29'); // Leap year
    });

    it('handles last day with interval > 1', () => {
      const rule: MonthlyByDateRecurrence = {
        type: 'monthly-date',
        interval: 2,
        dayOfMonth: 'last',
      };
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-03-31');
      expect(getNextOccurrence(rule, '2025-02-28')).toBe('2025-04-30');
    });
  });

  describe('leap year edge cases', () => {
    it('handles February 29th correctly in leap years', () => {
      // Starting from Feb 29 in leap year
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 29 };
      expect(getNextOccurrence(rule, '2024-02-29')).toBe('2024-03-29');

      // 29th going into February non-leap year
      expect(getNextOccurrence(rule, '2025-01-29')).toBe('2025-02-28'); // Clamped
    });

    it('handles 31st transitioning through February', () => {
      const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 31 };
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-02-28');
    });
  });

  it('throws error for invalid date format', () => {
    const rule: MonthlyByDateRecurrence = { type: 'monthly-date', interval: 1, dayOfMonth: 15 };
    expect(() => getNextOccurrence(rule, 'invalid')).toThrow('Invalid date format');
  });
});

// ============================================================================
// Monthly By-Weekday Recurrence Tests
// ============================================================================

describe('Monthly By-Weekday Recurrence', () => {
  describe('first weekday', () => {
    it('returns first Monday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'first',
        dayOfWeek: 'monday',
      };
      // Jan 6, 2025 is first Monday of Jan -> Feb 3 is first Monday of Feb
      expect(getNextOccurrence(rule, '2025-01-06')).toBe('2025-02-03');
    });

    it('returns first Friday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'first',
        dayOfWeek: 'friday',
      };
      // Jan 3, 2025 is first Friday of Jan -> Feb 7 is first Friday of Feb
      expect(getNextOccurrence(rule, '2025-01-03')).toBe('2025-02-07');
    });
  });

  describe('second/third/fourth weekday', () => {
    it('returns second Tuesday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'second',
        dayOfWeek: 'tuesday',
      };
      // Jan 14, 2025 is second Tuesday of Jan -> Feb 11 is second Tuesday of Feb
      expect(getNextOccurrence(rule, '2025-01-14')).toBe('2025-02-11');
    });

    it('returns third Wednesday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'third',
        dayOfWeek: 'wednesday',
      };
      // Jan 15, 2025 is third Wednesday of Jan -> Feb 19 is third Wednesday of Feb
      expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-02-19');
    });

    it('returns fourth Thursday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'fourth',
        dayOfWeek: 'thursday',
      };
      // Jan 23, 2025 is fourth Thursday of Jan -> Feb 27 is fourth Thursday of Feb
      expect(getNextOccurrence(rule, '2025-01-23')).toBe('2025-02-27');
    });
  });

  describe('last weekday', () => {
    it('returns last Friday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'last',
        dayOfWeek: 'friday',
      };
      // Jan 31, 2025 is last Friday of Jan -> Feb 28 is last Friday of Feb
      expect(getNextOccurrence(rule, '2025-01-31')).toBe('2025-02-28');
    });

    it('returns last Sunday of next month', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'last',
        dayOfWeek: 'sunday',
      };
      // Jan 26, 2025 is last Sunday of Jan -> Feb 23 is last Sunday of Feb
      expect(getNextOccurrence(rule, '2025-01-26')).toBe('2025-02-23');
    });

    it('handles last day of months with varying days', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'last',
        dayOfWeek: 'monday',
      };
      // Feb 24, 2025 is last Monday of Feb -> Mar 31 is last Monday of Mar
      expect(getNextOccurrence(rule, '2025-02-24')).toBe('2025-03-31');
    });
  });

  describe('interval greater than 1', () => {
    it('skips correct number of months', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 2,
        weekOrdinal: 'first',
        dayOfWeek: 'monday',
      };
      // Jan 6, 2025 -> skip 2 months -> Mar 3, 2025 (first Monday of March)
      expect(getNextOccurrence(rule, '2025-01-06')).toBe('2025-03-03');
    });

    it('handles interval 3 correctly', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 3,
        weekOrdinal: 'second',
        dayOfWeek: 'wednesday',
      };
      // Jan 8, 2025 (second Wed of Jan) -> skip 3 months -> Apr 9, 2025 (second Wed of Apr)
      expect(getNextOccurrence(rule, '2025-01-08')).toBe('2025-04-09');
    });
  });

  describe('fifth weekday edge cases', () => {
    it('handles months where fifth weekday exists', () => {
      // Most months only have 4 of each weekday, but some have 5
      // We don't support "fifth" ordinal, but the algorithm should work for first-fourth
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'fourth',
        dayOfWeek: 'monday',
      };
      // Should always find fourth Monday
      expect(getNextOccurrence(rule, '2025-01-27')).toBe('2025-02-24');
    });
  });

  describe('year boundary', () => {
    it('handles year transition correctly', () => {
      const rule: MonthlyByWeekdayRecurrence = {
        type: 'monthly-weekday',
        interval: 1,
        weekOrdinal: 'first',
        dayOfWeek: 'monday',
      };
      // Dec 2, 2024 is first Monday of Dec -> Jan 6, 2025 is first Monday of Jan
      expect(getNextOccurrence(rule, '2024-12-02')).toBe('2025-01-06');
    });
  });

  it('throws error for invalid date format', () => {
    const rule: MonthlyByWeekdayRecurrence = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'first',
      dayOfWeek: 'monday',
    };
    expect(() => getNextOccurrence(rule, 'invalid')).toThrow('Invalid date format');
  });
});

// ============================================================================
// Custom Recurrence Tests
// ============================================================================

describe('Custom Recurrence', () => {
  it('throws not implemented error', () => {
    const rule: CustomRecurrence = { type: 'custom', cronExpression: '0 0 * * *' };
    expect(() => getNextOccurrence(rule, '2025-01-15')).toThrow(
      'Custom cron-based recurrence is not yet implemented'
    );
  });
});

// ============================================================================
// Validation Tests
// ============================================================================

describe('validateRecurrenceRule', () => {
  describe('daily validation', () => {
    it('validates correct daily rules', () => {
      expect(validateRecurrenceRule({ type: 'daily', interval: 1 })).toBe(true);
      expect(validateRecurrenceRule({ type: 'daily', interval: 7 })).toBe(true);
      expect(validateRecurrenceRule({ type: 'daily', interval: 30 })).toBe(true);
    });

    it('rejects invalid daily rules', () => {
      expect(validateRecurrenceRule({ type: 'daily', interval: 0 })).toBe(false);
      expect(validateRecurrenceRule({ type: 'daily', interval: -1 })).toBe(false);
      expect(validateRecurrenceRule({ type: 'daily', interval: 1.5 })).toBe(false);
      expect(validateRecurrenceRule({ type: 'daily' })).toBe(false);
    });
  });

  describe('weekly validation', () => {
    it('validates correct weekly rules', () => {
      expect(validateRecurrenceRule({ type: 'weekly', interval: 1, daysOfWeek: ['monday'] })).toBe(
        true
      );
      expect(
        validateRecurrenceRule({
          type: 'weekly',
          interval: 2,
          daysOfWeek: ['monday', 'wednesday', 'friday'],
        })
      ).toBe(true);
      expect(
        validateRecurrenceRule({ type: 'weekly', interval: 1, daysOfWeek: ['sunday', 'saturday'] })
      ).toBe(true);
    });

    it('rejects invalid weekly rules', () => {
      expect(validateRecurrenceRule({ type: 'weekly', interval: 1, daysOfWeek: [] })).toBe(false);
      expect(validateRecurrenceRule({ type: 'weekly', interval: 1, daysOfWeek: ['invalid'] })).toBe(
        false
      );
      expect(validateRecurrenceRule({ type: 'weekly', interval: 0, daysOfWeek: ['monday'] })).toBe(
        false
      );
      expect(validateRecurrenceRule({ type: 'weekly', interval: 1 })).toBe(false);
    });
  });

  describe('monthly-date validation', () => {
    it('validates correct monthly-date rules', () => {
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 1 })).toBe(
        true
      );
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 15 })).toBe(
        true
      );
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 31 })).toBe(
        true
      );
      expect(
        validateRecurrenceRule({ type: 'monthly-date', interval: 2, dayOfMonth: 'last' })
      ).toBe(true);
    });

    it('rejects invalid monthly-date rules', () => {
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 0 })).toBe(
        false
      );
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 32 })).toBe(
        false
      );
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: -1 })).toBe(
        false
      );
      expect(
        validateRecurrenceRule({ type: 'monthly-date', interval: 1, dayOfMonth: 'first' })
      ).toBe(false);
      expect(validateRecurrenceRule({ type: 'monthly-date', interval: 1 })).toBe(false);
    });
  });

  describe('monthly-weekday validation', () => {
    it('validates correct monthly-weekday rules', () => {
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'first',
          dayOfWeek: 'monday',
        })
      ).toBe(true);
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 2,
          weekOrdinal: 'last',
          dayOfWeek: 'friday',
        })
      ).toBe(true);
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'fourth',
          dayOfWeek: 'sunday',
        })
      ).toBe(true);
    });

    it('rejects invalid monthly-weekday rules', () => {
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'fifth',
          dayOfWeek: 'monday',
        })
      ).toBe(false);
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'first',
          dayOfWeek: 'invalid',
        })
      ).toBe(false);
      expect(
        validateRecurrenceRule({
          type: 'monthly-weekday',
          interval: 0,
          weekOrdinal: 'first',
          dayOfWeek: 'monday',
        })
      ).toBe(false);
      expect(
        validateRecurrenceRule({ type: 'monthly-weekday', interval: 1, weekOrdinal: 'first' })
      ).toBe(false);
    });
  });

  describe('custom validation', () => {
    it('validates correct custom rules', () => {
      expect(validateRecurrenceRule({ type: 'custom', cronExpression: '0 0 * * *' })).toBe(true);
      expect(validateRecurrenceRule({ type: 'custom', cronExpression: '*/5 * * * *' })).toBe(true);
    });

    it('rejects invalid custom rules', () => {
      expect(validateRecurrenceRule({ type: 'custom', cronExpression: '' })).toBe(false);
      expect(validateRecurrenceRule({ type: 'custom' })).toBe(false);
    });
  });

  describe('general validation', () => {
    it('rejects invalid types', () => {
      expect(validateRecurrenceRule(null)).toBe(false);
      expect(validateRecurrenceRule(undefined)).toBe(false);
      expect(validateRecurrenceRule('string')).toBe(false);
      expect(validateRecurrenceRule(123)).toBe(false);
      expect(validateRecurrenceRule({})).toBe(false);
      expect(validateRecurrenceRule({ type: 'unknown', interval: 1 })).toBe(false);
    });
  });
});

// ============================================================================
// Description Tests
// ============================================================================

describe('describeRecurrence', () => {
  describe('daily descriptions', () => {
    it('describes daily recurrence correctly', () => {
      expect(describeRecurrence({ type: 'daily', interval: 1 })).toBe('Every day');
      expect(describeRecurrence({ type: 'daily', interval: 2 })).toBe('Every 2 days');
      expect(describeRecurrence({ type: 'daily', interval: 7 })).toBe('Every 7 days');
    });
  });

  describe('weekly descriptions', () => {
    it('describes weekly recurrence with single day', () => {
      expect(describeRecurrence({ type: 'weekly', interval: 1, daysOfWeek: ['monday'] })).toBe(
        'Every week on Mon'
      );
      expect(describeRecurrence({ type: 'weekly', interval: 2, daysOfWeek: ['friday'] })).toBe(
        'Every 2 weeks on Fri'
      );
    });

    it('describes weekly recurrence with multiple days', () => {
      expect(
        describeRecurrence({
          type: 'weekly',
          interval: 1,
          daysOfWeek: ['monday', 'wednesday', 'friday'],
        })
      ).toBe('Every week on Mon, Wed, Fri');
      expect(
        describeRecurrence({ type: 'weekly', interval: 1, daysOfWeek: ['saturday', 'sunday'] })
      ).toBe('Every week on Sat, Sun');
    });
  });

  describe('monthly-date descriptions', () => {
    it('describes monthly by date correctly', () => {
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 1 })).toBe(
        'Monthly on the 1st'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 2 })).toBe(
        'Monthly on the 2nd'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 3 })).toBe(
        'Monthly on the 3rd'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 15 })).toBe(
        'Monthly on the 15th'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 21 })).toBe(
        'Monthly on the 21st'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 22 })).toBe(
        'Monthly on the 22nd'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 23 })).toBe(
        'Monthly on the 23rd'
      );
    });

    it('describes monthly last day correctly', () => {
      expect(describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 'last' })).toBe(
        'Monthly on the last day'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 2, dayOfMonth: 'last' })).toBe(
        'Every 2 months on the last day'
      );
    });

    it('describes monthly with interval correctly', () => {
      expect(describeRecurrence({ type: 'monthly-date', interval: 2, dayOfMonth: 15 })).toBe(
        'Every 2 months on the 15th'
      );
      expect(describeRecurrence({ type: 'monthly-date', interval: 3, dayOfMonth: 1 })).toBe(
        'Every 3 months on the 1st'
      );
    });
  });

  describe('monthly-weekday descriptions', () => {
    it('describes monthly by weekday correctly', () => {
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'first',
          dayOfWeek: 'monday',
        })
      ).toBe('Monthly on the first Monday');
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'second',
          dayOfWeek: 'tuesday',
        })
      ).toBe('Monthly on the second Tuesday');
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'third',
          dayOfWeek: 'wednesday',
        })
      ).toBe('Monthly on the third Wednesday');
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'fourth',
          dayOfWeek: 'thursday',
        })
      ).toBe('Monthly on the fourth Thursday');
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 1,
          weekOrdinal: 'last',
          dayOfWeek: 'friday',
        })
      ).toBe('Monthly on the last Friday');
    });

    it('describes monthly weekday with interval correctly', () => {
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 2,
          weekOrdinal: 'first',
          dayOfWeek: 'monday',
        })
      ).toBe('Every 2 months on the first Monday');
      expect(
        describeRecurrence({
          type: 'monthly-weekday',
          interval: 3,
          weekOrdinal: 'last',
          dayOfWeek: 'sunday',
        })
      ).toBe('Every 3 months on the last Sunday');
    });
  });

  describe('custom descriptions', () => {
    it('describes custom recurrence correctly', () => {
      expect(describeRecurrence({ type: 'custom', cronExpression: '0 0 * * *' })).toBe(
        'Custom: 0 0 * * *'
      );
      expect(describeRecurrence({ type: 'custom', cronExpression: '*/15 * * * *' })).toBe(
        'Custom: */15 * * * *'
      );
    });
  });
});

// ============================================================================
// Edge Cases and Integration Tests
// ============================================================================

describe('Edge Cases', () => {
  it('fromDate on valid day returns next occurrence, not same day', () => {
    // Daily on Jan 15 returns Jan 16, not Jan 15
    const dailyRule: DailyRecurrence = { type: 'daily', interval: 1 };
    expect(getNextOccurrence(dailyRule, '2025-01-15')).toBe('2025-01-16');

    // Weekly Monday on a Monday returns next Monday
    const weeklyRule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: ['monday'] };
    expect(getNextOccurrence(weeklyRule, '2025-01-20')).toBe('2025-01-27'); // Jan 20 is Monday

    // Monthly 15th on 15th returns next month's 15th
    const monthlyRule: MonthlyByDateRecurrence = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 15,
    };
    expect(getNextOccurrence(monthlyRule, '2025-01-15')).toBe('2025-02-15');
  });

  it('handles very large intervals', () => {
    const rule: DailyRecurrence = { type: 'daily', interval: 365 };
    expect(getNextOccurrence(rule, '2025-01-15')).toBe('2026-01-15');

    const monthlyRule: MonthlyByDateRecurrence = {
      type: 'monthly-date',
      interval: 12,
      dayOfMonth: 1,
    };
    expect(getNextOccurrence(monthlyRule, '2025-01-01')).toBe('2026-01-01');
  });

  it('handles all days of week for weekly recurrence', () => {
    const rule: WeeklyRecurrence = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
    };
    // Every day should return next day
    expect(getNextOccurrence(rule, '2025-01-15')).toBe('2025-01-16'); // Wed -> Thu
    expect(getNextOccurrence(rule, '2025-01-18')).toBe('2025-01-19'); // Sat -> Sun
  });
});
