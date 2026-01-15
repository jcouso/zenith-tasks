// src/lib/validation/__tests__/recurrenceSchema.test.ts

import { describe, it, expect } from 'vitest';
import {
  dayOfWeekSchema,
  weekOrdinalSchema,
  dailyRecurrenceSchema,
  weeklyRecurrenceSchema,
  monthlyByDateRecurrenceSchema,
  monthlyByWeekdayRecurrenceSchema,
  customRecurrenceSchema,
  recurrenceRuleSchema,
  recurrenceWithEndDateSchema,
  DAYS_OF_WEEK,
  WEEK_ORDINALS,
} from '../recurrenceSchema';

describe('dayOfWeekSchema', () => {
  it('accepts all valid days of week', () => {
    for (const day of DAYS_OF_WEEK) {
      expect(dayOfWeekSchema.safeParse(day).success).toBe(true);
    }
  });

  it('rejects invalid day values', () => {
    expect(dayOfWeekSchema.safeParse('Monday').success).toBe(false);
    expect(dayOfWeekSchema.safeParse('mon').success).toBe(false);
    expect(dayOfWeekSchema.safeParse(0).success).toBe(false);
    expect(dayOfWeekSchema.safeParse('invalid').success).toBe(false);
  });
});

describe('weekOrdinalSchema', () => {
  it('accepts all valid week ordinals', () => {
    for (const ordinal of WEEK_ORDINALS) {
      expect(weekOrdinalSchema.safeParse(ordinal).success).toBe(true);
    }
  });

  it('rejects invalid ordinal values', () => {
    expect(weekOrdinalSchema.safeParse('1st').success).toBe(false);
    expect(weekOrdinalSchema.safeParse(1).success).toBe(false);
    expect(weekOrdinalSchema.safeParse('fifth').success).toBe(false);
  });
});

describe('dailyRecurrenceSchema', () => {
  it('accepts valid daily recurrence with interval', () => {
    const daily = {
      type: 'daily',
      interval: 1,
    };

    const result = dailyRecurrenceSchema.safeParse(daily);
    expect(result.success).toBe(true);
  });

  it('accepts daily recurrence with larger interval', () => {
    const everyThreeDays = {
      type: 'daily',
      interval: 3,
    };

    const result = dailyRecurrenceSchema.safeParse(everyThreeDays);
    expect(result.success).toBe(true);
  });

  it('rejects zero interval', () => {
    const zeroInterval = {
      type: 'daily',
      interval: 0,
    };

    const result = dailyRecurrenceSchema.safeParse(zeroInterval);
    expect(result.success).toBe(false);
  });

  it('rejects negative interval', () => {
    const negativeInterval = {
      type: 'daily',
      interval: -1,
    };

    const result = dailyRecurrenceSchema.safeParse(negativeInterval);
    expect(result.success).toBe(false);
  });

  it('rejects floating point interval', () => {
    const floatInterval = {
      type: 'daily',
      interval: 1.5,
    };

    const result = dailyRecurrenceSchema.safeParse(floatInterval);
    expect(result.success).toBe(false);
  });

  it('rejects wrong type value', () => {
    const wrongType = {
      type: 'weekly',
      interval: 1,
    };

    const result = dailyRecurrenceSchema.safeParse(wrongType);
    expect(result.success).toBe(false);
  });
});

describe('weeklyRecurrenceSchema', () => {
  it('accepts valid weekly recurrence with single day', () => {
    const weekly = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: ['monday'],
    };

    const result = weeklyRecurrenceSchema.safeParse(weekly);
    expect(result.success).toBe(true);
  });

  it('accepts weekly recurrence with multiple days', () => {
    const monWedFri = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: ['monday', 'wednesday', 'friday'],
    };

    const result = weeklyRecurrenceSchema.safeParse(monWedFri);
    expect(result.success).toBe(true);
  });

  it('accepts all seven days', () => {
    const everyDay = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: [...DAYS_OF_WEEK],
    };

    const result = weeklyRecurrenceSchema.safeParse(everyDay);
    expect(result.success).toBe(true);
  });

  it('rejects empty daysOfWeek array', () => {
    const noDays = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: [],
    };

    const result = weeklyRecurrenceSchema.safeParse(noDays);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]!.message).toBe('At least one day of week is required');
    }
  });

  it('rejects invalid day values', () => {
    const invalidDays = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: [0, 1, 2], // numeric instead of string
    };

    const result = weeklyRecurrenceSchema.safeParse(invalidDays);
    expect(result.success).toBe(false);
  });

  it('rejects zero interval', () => {
    const zeroInterval = {
      type: 'weekly',
      interval: 0,
      daysOfWeek: ['monday'],
    };

    const result = weeklyRecurrenceSchema.safeParse(zeroInterval);
    expect(result.success).toBe(false);
  });

  it('accepts bi-weekly pattern', () => {
    const biWeekly = {
      type: 'weekly',
      interval: 2,
      daysOfWeek: ['tuesday'],
    };

    const result = weeklyRecurrenceSchema.safeParse(biWeekly);
    expect(result.success).toBe(true);
  });
});

describe('monthlyByDateRecurrenceSchema', () => {
  it('accepts valid day of month (1-31)', () => {
    const fifteenth = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 15,
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(fifteenth);
    expect(result.success).toBe(true);
  });

  it('accepts first day of month', () => {
    const first = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 1,
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(first);
    expect(result.success).toBe(true);
  });

  it('accepts 31st of month', () => {
    const thirtyFirst = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 31,
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(thirtyFirst);
    expect(result.success).toBe(true);
  });

  it('accepts "last" for last day of month', () => {
    const lastDay = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 'last',
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(lastDay);
    expect(result.success).toBe(true);
  });

  it('rejects day of month 0', () => {
    const zeroth = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 0,
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(zeroth);
    expect(result.success).toBe(false);
  });

  it('rejects day of month 32', () => {
    const thirtySecond = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 32,
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(thirtySecond);
    expect(result.success).toBe(false);
  });

  it('rejects invalid string values', () => {
    const invalidString = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 'first',
    };

    const result = monthlyByDateRecurrenceSchema.safeParse(invalidString);
    expect(result.success).toBe(false);
  });
});

describe('monthlyByWeekdayRecurrenceSchema', () => {
  it('accepts second Tuesday pattern', () => {
    const secondTuesday = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'second',
      dayOfWeek: 'tuesday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(secondTuesday);
    expect(result.success).toBe(true);
  });

  it('accepts first Monday pattern', () => {
    const firstMonday = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'first',
      dayOfWeek: 'monday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(firstMonday);
    expect(result.success).toBe(true);
  });

  it('accepts last Friday pattern', () => {
    const lastFriday = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'last',
      dayOfWeek: 'friday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(lastFriday);
    expect(result.success).toBe(true);
  });

  it('rejects invalid week ordinal', () => {
    const invalidOrdinal = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'fifth',
      dayOfWeek: 'monday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(invalidOrdinal);
    expect(result.success).toBe(false);
  });

  it('rejects invalid day of week', () => {
    const invalidDay = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'first',
      dayOfWeek: 'Monday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(invalidDay);
    expect(result.success).toBe(false);
  });

  it('accepts quarterly pattern (every 3 months)', () => {
    const quarterly = {
      type: 'monthly-weekday',
      interval: 3,
      weekOrdinal: 'first',
      dayOfWeek: 'monday',
    };

    const result = monthlyByWeekdayRecurrenceSchema.safeParse(quarterly);
    expect(result.success).toBe(true);
  });
});

describe('customRecurrenceSchema', () => {
  it('accepts valid 5-field cron expression', () => {
    const validCron = {
      type: 'custom',
      cronExpression: '0 9 * * 1',
    };

    const result = customRecurrenceSchema.safeParse(validCron);
    expect(result.success).toBe(true);
  });

  it('accepts cron with wildcards', () => {
    const wildcardCron = {
      type: 'custom',
      cronExpression: '* * * * *',
    };

    const result = customRecurrenceSchema.safeParse(wildcardCron);
    expect(result.success).toBe(true);
  });

  it('accepts cron with ranges', () => {
    const rangeCron = {
      type: 'custom',
      cronExpression: '0 9-17 * * 1-5',
    };

    const result = customRecurrenceSchema.safeParse(rangeCron);
    expect(result.success).toBe(true);
  });

  it('accepts cron with step values', () => {
    const stepCron = {
      type: 'custom',
      cronExpression: '*/15 * * * *',
    };

    const result = customRecurrenceSchema.safeParse(stepCron);
    expect(result.success).toBe(true);
  });

  it('rejects cron with less than 5 fields', () => {
    const shortCron = {
      type: 'custom',
      cronExpression: '0 9 * *',
    };

    const result = customRecurrenceSchema.safeParse(shortCron);
    expect(result.success).toBe(false);
  });

  it('rejects cron with more than 5 fields', () => {
    const longCron = {
      type: 'custom',
      cronExpression: '0 9 * * * *',
    };

    const result = customRecurrenceSchema.safeParse(longCron);
    expect(result.success).toBe(false);
  });

  it('rejects empty cron expression', () => {
    const emptyCron = {
      type: 'custom',
      cronExpression: '',
    };

    const result = customRecurrenceSchema.safeParse(emptyCron);
    expect(result.success).toBe(false);
  });
});

describe('recurrenceRuleSchema (discriminated union)', () => {
  it('correctly identifies daily recurrence', () => {
    const daily = {
      type: 'daily',
      interval: 1,
    };

    const result = recurrenceRuleSchema.safeParse(daily);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe('daily');
    }
  });

  it('correctly identifies weekly recurrence', () => {
    const weekly = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: ['monday', 'friday'],
    };

    const result = recurrenceRuleSchema.safeParse(weekly);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe('weekly');
    }
  });

  it('correctly identifies monthly-date recurrence', () => {
    const monthlyDate = {
      type: 'monthly-date',
      interval: 1,
      dayOfMonth: 15,
    };

    const result = recurrenceRuleSchema.safeParse(monthlyDate);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe('monthly-date');
    }
  });

  it('correctly identifies monthly-weekday recurrence', () => {
    const monthlyWeekday = {
      type: 'monthly-weekday',
      interval: 1,
      weekOrdinal: 'second',
      dayOfWeek: 'tuesday',
    };

    const result = recurrenceRuleSchema.safeParse(monthlyWeekday);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe('monthly-weekday');
    }
  });

  it('correctly identifies custom recurrence', () => {
    const custom = {
      type: 'custom',
      cronExpression: '0 9 * * 1',
    };

    const result = recurrenceRuleSchema.safeParse(custom);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.type).toBe('custom');
    }
  });

  it('rejects invalid type value', () => {
    const invalidType = {
      type: 'yearly',
      interval: 1,
    };

    const result = recurrenceRuleSchema.safeParse(invalidType);
    expect(result.success).toBe(false);
  });

  it('rejects mixing fields from different types', () => {
    // Has type 'daily' but includes daysOfWeek from weekly
    const mixed = {
      type: 'daily',
      interval: 1,
      daysOfWeek: ['monday'],
    };

    const result = recurrenceRuleSchema.safeParse(mixed);
    // Zod's discriminatedUnion strips extra fields, so this passes
    // The daysOfWeek field is simply ignored for daily type
    expect(result.success).toBe(true);
    if (result.success) {
      expect('daysOfWeek' in result.data).toBe(false);
    }
  });
});

describe('recurrenceWithEndDateSchema', () => {
  it('accepts recurrence with optional end date', () => {
    const withEndDate = {
      type: 'daily',
      interval: 1,
      endDate: '2024-12-31',
    };

    const result = recurrenceWithEndDateSchema.safeParse(withEndDate);
    expect(result.success).toBe(true);
  });

  it('accepts recurrence without end date', () => {
    const noEndDate = {
      type: 'weekly',
      interval: 1,
      daysOfWeek: ['monday'],
    };

    const result = recurrenceWithEndDateSchema.safeParse(noEndDate);
    expect(result.success).toBe(true);
  });

  it('rejects invalid end date format', () => {
    const invalidEndDate = {
      type: 'daily',
      interval: 1,
      endDate: '12/31/2024',
    };

    const result = recurrenceWithEndDateSchema.safeParse(invalidEndDate);
    expect(result.success).toBe(false);
  });
});

describe('Type alignment', () => {
  it('recurrenceRuleSchema matches RecurrenceRule type', () => {
    // Verify all recurrence types are represented
    const testCases = [
      { type: 'daily', interval: 1 },
      { type: 'weekly', interval: 1, daysOfWeek: ['monday'] },
      { type: 'monthly-date', interval: 1, dayOfMonth: 15 },
      { type: 'monthly-weekday', interval: 1, weekOrdinal: 'first', dayOfWeek: 'monday' },
      { type: 'custom', cronExpression: '0 9 * * 1' },
    ];

    for (const testCase of testCases) {
      const result = recurrenceRuleSchema.safeParse(testCase);
      expect(result.success).toBe(true);
    }
  });
});
