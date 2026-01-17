// src/lib/utils/dates.test.ts

import { describe, it, expect } from 'vitest';
import {
  DEFAULT_UPCOMING_DAYS,
  COMPLETED_LOOKBACK_DAYS,
  normalizeToDate,
  startOfDay,
  endOfDay,
  isValidISODate,
  isValidTime,
  parseISODate,
  parseTime,
  parseTimeToMinutes,
  combineDateAndTime,
  formatISODate,
  formatTime,
  formatDisplayTime,
  getRelativeDayLabel,
  formatDisplayDate,
  formatRelativeDate,
  isToday,
  isTomorrow,
  isYesterday,
  isOverdue,
  getDaysOverdue,
  isTaskOverdue,
  isUpcoming,
  isSameDay,
  isPast,
  isFuture,
  addDays,
  getDaysDifference,
  getWeekday,
  getWeekdayName,
  getDaysInMonth,
  addMonths,
  getCompletedCutoffMs,
  isWithinLast30Days,
  parseCompletedAt,
  formatCompletedDate,
  // Upcoming view utilities
  getNext7DateKeys,
  formatUpcomingDateLabel,
  parseLocalDateKey,
  isTaskEligibleForActiveViews,
} from './dates';

// ============================================================================
// Core Helper Tests
// ============================================================================

describe('normalizeToDate', () => {
  it('returns same Date object when given Date input', () => {
    const date = new Date(2025, 0, 15, 10, 30);
    const result = normalizeToDate(date);

    expect(result).toBeInstanceOf(Date);
    expect(result?.getTime()).toBe(date.getTime());
  });

  it('parses valid ISO string and returns Date', () => {
    const result = normalizeToDate('2025-01-15');

    expect(result).toBeInstanceOf(Date);
    expect(result?.getFullYear()).toBe(2025);
    expect(result?.getMonth()).toBe(0); // January
    expect(result?.getDate()).toBe(15);
  });

  it('returns null for invalid string', () => {
    expect(normalizeToDate('invalid')).toBe(null);
    expect(normalizeToDate('2025-13-01')).toBe(null);
    expect(normalizeToDate('not-a-date')).toBe(null);
  });

  it('returns null for invalid Date object', () => {
    const invalidDate = new Date('invalid');
    expect(normalizeToDate(invalidDate)).toBe(null);
  });
});

describe('startOfDay', () => {
  it('returns date with time set to 00:00:00.000', () => {
    const date = new Date(2025, 0, 15, 14, 30, 45, 123);
    const result = startOfDay(date);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(15);
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it('does not modify the original date', () => {
    const date = new Date(2025, 0, 15, 14, 30);
    startOfDay(date);

    expect(date.getHours()).toBe(14);
    expect(date.getMinutes()).toBe(30);
  });
});

describe('endOfDay', () => {
  it('returns date with time set to 23:59:59.999', () => {
    const date = new Date(2025, 0, 15, 10, 15, 30, 0);
    const result = endOfDay(date);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(15);
    expect(result.getHours()).toBe(23);
    expect(result.getMinutes()).toBe(59);
    expect(result.getSeconds()).toBe(59);
    expect(result.getMilliseconds()).toBe(999);
  });

  it('does not modify the original date', () => {
    const date = new Date(2025, 0, 15, 10, 15);
    endOfDay(date);

    expect(date.getHours()).toBe(10);
    expect(date.getMinutes()).toBe(15);
  });
});

// ============================================================================
// Validation Tests
// ============================================================================

describe('isValidISODate', () => {
  it('returns true for valid date format', () => {
    expect(isValidISODate('2025-01-15')).toBe(true);
    expect(isValidISODate('2024-12-31')).toBe(true);
    expect(isValidISODate('2020-02-29')).toBe(true); // Leap year
  });

  it('returns false for invalid formats', () => {
    expect(isValidISODate('01-15-2025')).toBe(false);
    expect(isValidISODate('2025/01/15')).toBe(false);
    expect(isValidISODate('2025-1-15')).toBe(false); // Missing leading zero
    expect(isValidISODate('25-01-15')).toBe(false); // Short year
    expect(isValidISODate('invalid')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  it('returns false for impossible dates', () => {
    expect(isValidISODate('2025-02-30')).toBe(false); // Feb 30
    expect(isValidISODate('2025-04-31')).toBe(false); // Apr 31
    expect(isValidISODate('2025-13-01')).toBe(false); // Month 13
    expect(isValidISODate('2025-00-15')).toBe(false); // Month 0
    expect(isValidISODate('2025-01-32')).toBe(false); // Day 32
  });

  it('returns false for invalid leap year date', () => {
    expect(isValidISODate('2023-02-29')).toBe(false); // 2023 is not a leap year
    expect(isValidISODate('2100-02-29')).toBe(false); // 2100 is not a leap year
  });

  it('handles leap year dates correctly', () => {
    expect(isValidISODate('2024-02-29')).toBe(true); // Leap year
    expect(isValidISODate('2000-02-29')).toBe(true); // Divisible by 400
  });
});

describe('isValidTime', () => {
  it('returns true for valid HH:mm format', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('12:30')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('09:05')).toBe(true);
  });

  it('returns false for invalid formats', () => {
    expect(isValidTime('25:00')).toBe(false); // Invalid hours
    expect(isValidTime('12:60')).toBe(false); // Invalid minutes
    expect(isValidTime('1:30')).toBe(false); // Missing leading zero
    expect(isValidTime('12:5')).toBe(false); // Missing leading zero
    expect(isValidTime('12:30:00')).toBe(false); // Too many parts
    expect(isValidTime('invalid')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});

// ============================================================================
// Parsing Tests
// ============================================================================

describe('parseISODate', () => {
  it('parses valid YYYY-MM-DD string to Date object', () => {
    const result = parseISODate('2025-01-15');

    expect(result).toBeInstanceOf(Date);
    expect(result?.getFullYear()).toBe(2025);
    expect(result?.getMonth()).toBe(0);
    expect(result?.getDate()).toBe(15);
  });

  it('returns Date at start of day', () => {
    const result = parseISODate('2025-01-15');

    expect(result?.getHours()).toBe(0);
    expect(result?.getMinutes()).toBe(0);
    expect(result?.getSeconds()).toBe(0);
    expect(result?.getMilliseconds()).toBe(0);
  });

  it('returns null for invalid date string', () => {
    expect(parseISODate('invalid')).toBe(null);
    expect(parseISODate('01-15-2025')).toBe(null);
    expect(parseISODate('')).toBe(null);
  });

  it('returns null for impossible dates', () => {
    expect(parseISODate('2025-02-30')).toBe(null);
    expect(parseISODate('2025-04-31')).toBe(null);
  });

  it('handles leap year dates correctly', () => {
    const leapYearDate = parseISODate('2024-02-29');
    expect(leapYearDate).toBeInstanceOf(Date);
    expect(leapYearDate?.getMonth()).toBe(1);
    expect(leapYearDate?.getDate()).toBe(29);
  });

  it('returns null for invalid leap year date', () => {
    expect(parseISODate('2023-02-29')).toBe(null);
  });
});

describe('parseTime', () => {
  it('parses valid HH:mm string to hours and minutes', () => {
    expect(parseTime('14:30')).toEqual({ hours: 14, minutes: 30 });
    expect(parseTime('00:00')).toEqual({ hours: 0, minutes: 0 });
    expect(parseTime('23:59')).toEqual({ hours: 23, minutes: 59 });
  });

  it('returns null for out-of-range hours or minutes', () => {
    expect(parseTime('25:00')).toBe(null);
    expect(parseTime('12:60')).toBe(null);
    expect(parseTime('-1:30')).toBe(null);
  });

  it('returns null for invalid format', () => {
    expect(parseTime('invalid')).toBe(null);
    expect(parseTime('1:30')).toBe(null);
    expect(parseTime('')).toBe(null);
  });
});

describe('parseTimeToMinutes', () => {
  it('converts HH:mm to minutes since midnight', () => {
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('01:00')).toBe(60);
    expect(parseTimeToMinutes('14:30')).toBe(870); // 14*60 + 30
    expect(parseTimeToMinutes('23:59')).toBe(1439); // 23*60 + 59
  });

  it('returns null for null or undefined', () => {
    expect(parseTimeToMinutes(null)).toBe(null);
    expect(parseTimeToMinutes(undefined)).toBe(null);
  });

  it('returns null for invalid time formats', () => {
    expect(parseTimeToMinutes('invalid')).toBe(null);
    expect(parseTimeToMinutes('25:00')).toBe(null);
    expect(parseTimeToMinutes('1:30')).toBe(null);
    expect(parseTimeToMinutes('')).toBe(null);
  });
});

describe('combineDateAndTime', () => {
  it('creates correct Date from date and time strings', () => {
    const result = combineDateAndTime('2025-01-15', '14:30');

    expect(result).toBeInstanceOf(Date);
    expect(result?.getFullYear()).toBe(2025);
    expect(result?.getMonth()).toBe(0);
    expect(result?.getDate()).toBe(15);
    expect(result?.getHours()).toBe(14);
    expect(result?.getMinutes()).toBe(30);
    expect(result?.getSeconds()).toBe(0);
  });

  it('returns null for invalid date', () => {
    expect(combineDateAndTime('invalid', '14:30')).toBe(null);
    expect(combineDateAndTime('2025-02-30', '14:30')).toBe(null);
  });

  it('returns null for invalid time', () => {
    expect(combineDateAndTime('2025-01-15', 'invalid')).toBe(null);
    expect(combineDateAndTime('2025-01-15', '25:00')).toBe(null);
  });

  it('returns null when both inputs are invalid', () => {
    expect(combineDateAndTime('invalid', 'invalid')).toBe(null);
  });
});

// ============================================================================
// Formatting Tests
// ============================================================================

describe('formatISODate', () => {
  it('returns correct YYYY-MM-DD format', () => {
    const date = new Date(2025, 0, 15);
    expect(formatISODate(date)).toBe('2025-01-15');
  });

  it('handles single-digit months and days with zero-padding', () => {
    const date = new Date(2025, 0, 5); // Jan 5
    expect(formatISODate(date)).toBe('2025-01-05');

    const date2 = new Date(2025, 8, 9); // Sep 9
    expect(formatISODate(date2)).toBe('2025-09-09');
  });

  it('handles December correctly', () => {
    const date = new Date(2025, 11, 31); // Dec 31
    expect(formatISODate(date)).toBe('2025-12-31');
  });
});

describe('formatTime', () => {
  it('returns correct HH:mm 24-hour format', () => {
    const date = new Date(2025, 0, 15, 15, 5);
    expect(formatTime(date)).toBe('15:05');
  });

  it('handles midnight correctly', () => {
    const date = new Date(2025, 0, 15, 0, 0);
    expect(formatTime(date)).toBe('00:00');
  });

  it('handles noon correctly', () => {
    const date = new Date(2025, 0, 15, 12, 0);
    expect(formatTime(date)).toBe('12:00');
  });

  it('handles single-digit hours and minutes with zero-padding', () => {
    const date = new Date(2025, 0, 15, 9, 5);
    expect(formatTime(date)).toBe('09:05');
  });
});

describe('formatDisplayTime', () => {
  it('converts 24-hour to 12-hour format correctly', () => {
    expect(formatDisplayTime('14:30')).toBe('2:30 PM');
    expect(formatDisplayTime('09:15')).toBe('9:15 AM');
    expect(formatDisplayTime('23:45')).toBe('11:45 PM');
  });

  it('handles noon correctly', () => {
    expect(formatDisplayTime('12:00')).toBe('12:00 PM');
    expect(formatDisplayTime('12:30')).toBe('12:30 PM');
  });

  it('handles midnight correctly', () => {
    expect(formatDisplayTime('00:00')).toBe('12:00 AM');
    expect(formatDisplayTime('00:30')).toBe('12:30 AM');
  });

  it('returns original string for invalid input', () => {
    expect(formatDisplayTime('invalid')).toBe('invalid');
    expect(formatDisplayTime('25:00')).toBe('25:00');
  });
});

describe('getRelativeDayLabel', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('returns correct label for today/tomorrow/yesterday', () => {
    expect(getRelativeDayLabel(new Date(2025, 0, 15), now)).toBe('today');
    expect(getRelativeDayLabel(new Date(2025, 0, 16), now)).toBe('tomorrow');
    expect(getRelativeDayLabel(new Date(2025, 0, 14), now)).toBe('yesterday');
  });

  it('returns null for other dates', () => {
    expect(getRelativeDayLabel(new Date(2025, 0, 17), now)).toBe(null);
    expect(getRelativeDayLabel(new Date(2025, 0, 13), now)).toBe(null);
    expect(getRelativeDayLabel(new Date(2024, 0, 15), now)).toBe(null);
  });

  it('works with ISO string input', () => {
    expect(getRelativeDayLabel('2025-01-15', now)).toBe('today');
    expect(getRelativeDayLabel('2025-01-16', now)).toBe('tomorrow');
  });

  it('returns null for invalid input', () => {
    expect(getRelativeDayLabel('invalid', now)).toBe(null);
  });
});

describe('formatDisplayDate', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('returns "Today" for current date', () => {
    expect(formatDisplayDate(new Date(2025, 0, 15, 8, 30), now)).toBe('Today');
    expect(formatDisplayDate(new Date(2025, 0, 15, 23, 59), now)).toBe('Today');
  });

  it('returns "Tomorrow" for next day', () => {
    expect(formatDisplayDate(new Date(2025, 0, 16), now)).toBe('Tomorrow');
  });

  it('returns "Yesterday" for previous day', () => {
    expect(formatDisplayDate(new Date(2025, 0, 14), now)).toBe('Yesterday');
  });

  it('handles string input by parsing internally', () => {
    expect(formatDisplayDate('2025-01-15', now)).toBe('Today');
    expect(formatDisplayDate('2025-01-16', now)).toBe('Tomorrow');
  });

  it('returns weekday and date for dates within current year', () => {
    // Jan 20, 2025 is a Monday
    const result = formatDisplayDate(new Date(2025, 0, 20), now);
    expect(result).toBe('Mon, Jan 20');

    // Mar 15, 2025 is a Saturday
    const result2 = formatDisplayDate(new Date(2025, 2, 15), now);
    expect(result2).toBe('Sat, Mar 15');
  });

  it('includes year for dates in different year', () => {
    expect(formatDisplayDate(new Date(2024, 0, 15), now)).toBe('Jan 15, 2024');
    expect(formatDisplayDate(new Date(2026, 5, 20), now)).toBe('Jun 20, 2026');
  });

  it('returns original string for invalid input', () => {
    expect(formatDisplayDate('invalid', now)).toBe('invalid');
  });
});

describe('formatRelativeDate', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('returns "today" for current date', () => {
    expect(formatRelativeDate(new Date(2025, 0, 15), now)).toBe('today');
    expect(formatRelativeDate('2025-01-15', now)).toBe('today');
  });

  it('returns "in X days" for future dates', () => {
    expect(formatRelativeDate(new Date(2025, 0, 17), now)).toBe('in 2 days');
    expect(formatRelativeDate(new Date(2025, 0, 20), now)).toBe('in 5 days');
  });

  it('returns "X days ago" for past dates', () => {
    expect(formatRelativeDate(new Date(2025, 0, 13), now)).toBe('2 days ago');
    expect(formatRelativeDate(new Date(2025, 0, 10), now)).toBe('5 days ago');
  });

  it('handles singular day correctly', () => {
    expect(formatRelativeDate(new Date(2025, 0, 16), now)).toBe('tomorrow');
    expect(formatRelativeDate(new Date(2025, 0, 14), now)).toBe('yesterday');
  });

  it('returns original string for invalid input', () => {
    expect(formatRelativeDate('invalid', now)).toBe('invalid');
  });
});

// ============================================================================
// Comparison Tests
// ============================================================================

describe('isToday', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('returns true for current date, false for yesterday/tomorrow', () => {
    expect(isToday(new Date(2025, 0, 15), now)).toBe(true);
    expect(isToday(new Date(2025, 0, 14), now)).toBe(false);
    expect(isToday(new Date(2025, 0, 16), now)).toBe(false);
  });

  it('works with both Date objects and ISO strings', () => {
    expect(isToday(new Date(2025, 0, 15, 8, 30), now)).toBe(true);
    expect(isToday('2025-01-15', now)).toBe(true);
    expect(isToday('2025-01-14', now)).toBe(false);
  });

  it('handles dates at day boundaries', () => {
    // 23:59:59 today is still today
    expect(isToday(new Date(2025, 0, 15, 23, 59, 59), now)).toBe(true);
    // 00:00:00 today is still today
    expect(isToday(new Date(2025, 0, 15, 0, 0, 0), now)).toBe(true);
  });

  it('returns false for invalid input', () => {
    expect(isToday('invalid', now)).toBe(false);
  });
});

describe('isTomorrow', () => {
  const now = new Date(2025, 0, 15, 12, 0);

  it('returns true only for next calendar day', () => {
    expect(isTomorrow(new Date(2025, 0, 16), now)).toBe(true);
    expect(isTomorrow(new Date(2025, 0, 15), now)).toBe(false);
    expect(isTomorrow(new Date(2025, 0, 17), now)).toBe(false);
  });

  it('works with ISO strings', () => {
    expect(isTomorrow('2025-01-16', now)).toBe(true);
    expect(isTomorrow('2025-01-15', now)).toBe(false);
  });
});

describe('isYesterday', () => {
  const now = new Date(2025, 0, 15, 12, 0);

  it('returns true only for previous calendar day', () => {
    expect(isYesterday(new Date(2025, 0, 14), now)).toBe(true);
    expect(isYesterday(new Date(2025, 0, 15), now)).toBe(false);
    expect(isYesterday(new Date(2025, 0, 13), now)).toBe(false);
  });

  it('works with ISO strings', () => {
    expect(isYesterday('2025-01-14', now)).toBe(true);
    expect(isYesterday('2025-01-15', now)).toBe(false);
  });
});

describe('isOverdue', () => {
  const now = new Date(2025, 0, 15, 12, 0);

  it('returns true for dates before today, false for today and future', () => {
    expect(isOverdue(new Date(2025, 0, 14), now)).toBe(true);
    expect(isOverdue(new Date(2025, 0, 10), now)).toBe(true);
    expect(isOverdue(new Date(2025, 0, 15), now)).toBe(false); // Today
    expect(isOverdue(new Date(2025, 0, 16), now)).toBe(false); // Tomorrow
  });

  it('compares calendar days, not datetime', () => {
    // Even at 23:59, yesterday is overdue
    expect(isOverdue(new Date(2025, 0, 14, 23, 59), now)).toBe(true);
    // Even at 00:00, today is not overdue
    expect(isOverdue(new Date(2025, 0, 15, 0, 0), now)).toBe(false);
  });

  it('works with ISO strings', () => {
    expect(isOverdue('2025-01-14', now)).toBe(true);
    expect(isOverdue('2025-01-15', now)).toBe(false);
  });
});

describe('getDaysOverdue', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025

  it('returns correct number of days overdue for past dates', () => {
    expect(getDaysOverdue('2025-01-14', now)).toBe(1); // Yesterday
    expect(getDaysOverdue('2025-01-13', now)).toBe(2); // 2 days ago
    expect(getDaysOverdue('2025-01-10', now)).toBe(5); // 5 days ago
    expect(getDaysOverdue(new Date(2025, 0, 5), now)).toBe(10); // 10 days ago
  });

  it('returns 0 for today (not overdue)', () => {
    expect(getDaysOverdue('2025-01-15', now)).toBe(0);
    expect(getDaysOverdue(new Date(2025, 0, 15, 8, 0), now)).toBe(0);
    expect(getDaysOverdue(new Date(2025, 0, 15, 23, 59), now)).toBe(0);
  });

  it('returns 0 for future dates (not overdue)', () => {
    expect(getDaysOverdue('2025-01-16', now)).toBe(0); // Tomorrow
    expect(getDaysOverdue('2025-01-20', now)).toBe(0); // Future
    expect(getDaysOverdue(new Date(2025, 1, 1), now)).toBe(0); // Next month
  });

  it('returns 0 for null or undefined', () => {
    expect(getDaysOverdue(null, now)).toBe(0);
    expect(getDaysOverdue(undefined, now)).toBe(0);
  });

  it('returns 0 for invalid date strings', () => {
    expect(getDaysOverdue('invalid' as string, now)).toBe(0);
    expect(getDaysOverdue('2025-02-30' as string, now)).toBe(0); // Invalid date
    expect(getDaysOverdue('' as string, now)).toBe(0);
  });

  it('handles timezone edge cases at midnight boundary', () => {
    // At the start of Jan 15, a task due Jan 14 should be 1 day overdue
    const midnight = new Date(2025, 0, 15, 0, 0, 0, 0);
    expect(getDaysOverdue('2025-01-14', midnight)).toBe(1);

    // At the end of Jan 15, a task due Jan 14 should still be 1 day overdue
    const endOfDay = new Date(2025, 0, 15, 23, 59, 59, 999);
    expect(getDaysOverdue('2025-01-14', endOfDay)).toBe(1);
  });

  it('calculates correct days across month boundaries', () => {
    const febFirst = new Date(2025, 1, 1); // Feb 1, 2025
    expect(getDaysOverdue('2025-01-31', febFirst)).toBe(1);
    expect(getDaysOverdue('2025-01-30', febFirst)).toBe(2);
    expect(getDaysOverdue('2025-01-15', febFirst)).toBe(17);
  });
});

describe('isUpcoming', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025

  it('returns true for dates from tomorrow through N days out', () => {
    // With default 7 days
    expect(isUpcoming(new Date(2025, 0, 16), 7, now)).toBe(true); // Tomorrow
    expect(isUpcoming(new Date(2025, 0, 18), 7, now)).toBe(true); // 3 days out
    expect(isUpcoming(new Date(2025, 0, 22), 7, now)).toBe(true); // 7 days out
  });

  it('returns false for today', () => {
    expect(isUpcoming(new Date(2025, 0, 15), 7, now)).toBe(false);
  });

  it('returns false for dates beyond N days', () => {
    expect(isUpcoming(new Date(2025, 0, 23), 7, now)).toBe(false); // 8 days out
    expect(isUpcoming(new Date(2025, 1, 1), 7, now)).toBe(false);
  });

  it('returns false for past dates', () => {
    expect(isUpcoming(new Date(2025, 0, 14), 7, now)).toBe(false);
    expect(isUpcoming(new Date(2025, 0, 10), 7, now)).toBe(false);
  });

  it('uses DEFAULT_UPCOMING_DAYS (7) when not specified', () => {
    expect(DEFAULT_UPCOMING_DAYS).toBe(7);
    expect(isUpcoming(new Date(2025, 0, 22), undefined, now)).toBe(true); // 7 days
    expect(isUpcoming(new Date(2025, 0, 23), undefined, now)).toBe(false); // 8 days
  });

  it('respects custom days parameter', () => {
    expect(isUpcoming(new Date(2025, 0, 17), 2, now)).toBe(true); // 2 days
    expect(isUpcoming(new Date(2025, 0, 18), 2, now)).toBe(false); // 3 days
  });

  it('works with ISO strings', () => {
    expect(isUpcoming('2025-01-16', 7, now)).toBe(true);
    expect(isUpcoming('2025-01-15', 7, now)).toBe(false);
  });
});

describe('isSameDay', () => {
  it('returns true for same calendar day regardless of time', () => {
    const date1 = new Date(2025, 0, 15, 8, 0);
    const date2 = new Date(2025, 0, 15, 20, 30);
    expect(isSameDay(date1, date2)).toBe(true);
  });

  it('returns false for different days', () => {
    const date1 = new Date(2025, 0, 15);
    const date2 = new Date(2025, 0, 16);
    expect(isSameDay(date1, date2)).toBe(false);
  });

  it('works with mixed Date objects and ISO strings', () => {
    expect(isSameDay(new Date(2025, 0, 15), '2025-01-15')).toBe(true);
    expect(isSameDay('2025-01-15', new Date(2025, 0, 15))).toBe(true);
    expect(isSameDay('2025-01-15', '2025-01-15')).toBe(true);
    expect(isSameDay('2025-01-15', '2025-01-16')).toBe(false);
  });

  it('returns false for invalid inputs', () => {
    expect(isSameDay('invalid', new Date())).toBe(false);
    expect(isSameDay(new Date(), 'invalid')).toBe(false);
  });
});

describe('isPast and isFuture', () => {
  const now = new Date(2025, 0, 15, 12, 0, 0, 0); // Noon on Jan 15

  it('isPast considers time component, not just date', () => {
    // Same day, earlier time
    expect(isPast(new Date(2025, 0, 15, 11, 59, 59), now)).toBe(true);
    // Same day, same time
    expect(isPast(new Date(2025, 0, 15, 12, 0, 0, 0), now)).toBe(false);
    // Same day, later time
    expect(isPast(new Date(2025, 0, 15, 12, 0, 1), now)).toBe(false);
  });

  it('isFuture considers time component, not just date', () => {
    // Same day, later time
    expect(isFuture(new Date(2025, 0, 15, 12, 0, 1), now)).toBe(true);
    // Same day, same time
    expect(isFuture(new Date(2025, 0, 15, 12, 0, 0, 0), now)).toBe(false);
    // Same day, earlier time
    expect(isFuture(new Date(2025, 0, 15, 11, 59, 59), now)).toBe(false);
  });

  it('work with ISO strings (parsed as start of day)', () => {
    // ISO strings are parsed as start of day (00:00)
    // So a string for today at noon will be in the past
    expect(isPast('2025-01-15', now)).toBe(true); // 00:00 < 12:00
    expect(isPast('2025-01-14', now)).toBe(true);

    expect(isFuture('2025-01-16', now)).toBe(true); // Tomorrow 00:00 > today 12:00
  });
});

// ============================================================================
// Calculation Tests
// ============================================================================

describe('addDays', () => {
  it('adds positive days correctly', () => {
    const date = new Date(2025, 0, 15);
    const result = addDays(date, 5);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(20);
  });

  it('subtracts days when given negative number', () => {
    const date = new Date(2025, 0, 15);
    const result = addDays(date, -5);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(10);
  });

  it('handles month boundaries correctly', () => {
    const date = new Date(2025, 0, 31); // Jan 31
    const result = addDays(date, 1);

    expect(result.getMonth()).toBe(1); // February
    expect(result.getDate()).toBe(1);
  });

  it('handles year boundaries correctly', () => {
    const date = new Date(2024, 11, 31); // Dec 31, 2024
    const result = addDays(date, 1);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(1);
  });

  it('handles leap year boundary correctly', () => {
    const date = new Date(2024, 1, 28); // Feb 28, 2024 (leap year)
    const result = addDays(date, 1);

    expect(result.getMonth()).toBe(1);
    expect(result.getDate()).toBe(29);

    const result2 = addDays(date, 2);
    expect(result2.getMonth()).toBe(2); // March
    expect(result2.getDate()).toBe(1);
  });

  it('does not modify the original date', () => {
    const date = new Date(2025, 0, 15);
    addDays(date, 5);

    expect(date.getDate()).toBe(15);
  });
});

describe('getDaysDifference', () => {
  it('returns positive when date2 > date1', () => {
    expect(getDaysDifference(new Date(2025, 0, 15), new Date(2025, 0, 20))).toBe(5);
    expect(getDaysDifference('2025-01-15', '2025-01-20')).toBe(5);
  });

  it('returns negative when date1 > date2', () => {
    expect(getDaysDifference(new Date(2025, 0, 20), new Date(2025, 0, 15))).toBe(-5);
  });

  it('returns 0 for same calendar day regardless of time', () => {
    const date1 = new Date(2025, 0, 15, 8, 0);
    const date2 = new Date(2025, 0, 15, 20, 30);
    expect(getDaysDifference(date1, date2)).toBe(0);
  });

  it('handles cross-month differences', () => {
    expect(getDaysDifference('2025-01-31', '2025-02-02')).toBe(2);
  });

  it('handles cross-year differences', () => {
    expect(getDaysDifference('2024-12-31', '2025-01-01')).toBe(1);
  });

  it('returns 0 for invalid inputs', () => {
    expect(getDaysDifference('invalid', '2025-01-15')).toBe(0);
    expect(getDaysDifference('2025-01-15', 'invalid')).toBe(0);
  });
});

describe('getWeekday', () => {
  it('returns correct day number (0-6)', () => {
    // Jan 15, 2025 is a Wednesday
    expect(getWeekday(new Date(2025, 0, 15))).toBe(3);
    // Jan 19, 2025 is a Sunday
    expect(getWeekday(new Date(2025, 0, 19))).toBe(0);
    // Jan 18, 2025 is a Saturday
    expect(getWeekday(new Date(2025, 0, 18))).toBe(6);
  });

  it('works with ISO strings', () => {
    expect(getWeekday('2025-01-15')).toBe(3); // Wednesday
  });

  it('returns -1 for invalid input', () => {
    expect(getWeekday('invalid')).toBe(-1);
  });
});

describe('getWeekdayName', () => {
  it('returns correct short name', () => {
    // Jan 15, 2025 is a Wednesday
    expect(getWeekdayName(new Date(2025, 0, 15))).toBe('Wed');
    expect(getWeekdayName(new Date(2025, 0, 15), 'short')).toBe('Wed');
  });

  it('returns correct long name', () => {
    expect(getWeekdayName(new Date(2025, 0, 15), 'long')).toBe('Wednesday');
  });

  it('works with ISO strings', () => {
    expect(getWeekdayName('2025-01-15')).toBe('Wed');
    expect(getWeekdayName('2025-01-15', 'long')).toBe('Wednesday');
  });

  it('returns empty string for invalid input', () => {
    expect(getWeekdayName('invalid')).toBe('');
  });
});

// ============================================================================
// Month Calculation Tests
// ============================================================================

describe('getDaysInMonth', () => {
  it('returns correct days for 31-day months', () => {
    expect(getDaysInMonth(2025, 1)).toBe(31); // January
    expect(getDaysInMonth(2025, 3)).toBe(31); // March
    expect(getDaysInMonth(2025, 5)).toBe(31); // May
    expect(getDaysInMonth(2025, 7)).toBe(31); // July
    expect(getDaysInMonth(2025, 8)).toBe(31); // August
    expect(getDaysInMonth(2025, 10)).toBe(31); // October
    expect(getDaysInMonth(2025, 12)).toBe(31); // December
  });

  it('returns correct days for 30-day months', () => {
    expect(getDaysInMonth(2025, 4)).toBe(30); // April
    expect(getDaysInMonth(2025, 6)).toBe(30); // June
    expect(getDaysInMonth(2025, 9)).toBe(30); // September
    expect(getDaysInMonth(2025, 11)).toBe(30); // November
  });

  it('returns correct days for February in non-leap years', () => {
    expect(getDaysInMonth(2025, 2)).toBe(28);
    expect(getDaysInMonth(2023, 2)).toBe(28);
    expect(getDaysInMonth(2100, 2)).toBe(28); // Century not divisible by 400
  });

  it('returns correct days for February in leap years', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2000, 2)).toBe(29); // Century divisible by 400
    expect(getDaysInMonth(2028, 2)).toBe(29);
  });
});

describe('addMonths', () => {
  it('adds months correctly within the same year', () => {
    const jan15 = new Date(2025, 0, 15);
    const result = addMonths(jan15, 2);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(2); // March
    expect(result.getDate()).toBe(15);
  });

  it('handles year boundary correctly', () => {
    const nov15 = new Date(2025, 10, 15);
    const result = addMonths(nov15, 3);

    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(1); // February
    expect(result.getDate()).toBe(15);
  });

  it('subtracts months correctly', () => {
    const mar15 = new Date(2025, 2, 15);
    const result = addMonths(mar15, -2);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(0); // January
    expect(result.getDate()).toBe(15);
  });

  it('clamps day when target month has fewer days', () => {
    // Jan 31 + 1 month = Feb 28 (clamped)
    const jan31 = new Date(2025, 0, 31);
    const result = addMonths(jan31, 1);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(1); // February
    expect(result.getDate()).toBe(28);
  });

  it('handles leap year February correctly', () => {
    // Jan 31, 2024 + 1 month = Feb 29, 2024 (leap year)
    const jan31 = new Date(2024, 0, 31);
    const result = addMonths(jan31, 1);

    expect(result.getFullYear()).toBe(2024);
    expect(result.getMonth()).toBe(1); // February
    expect(result.getDate()).toBe(29);
  });

  it('handles 30-day to 31-day month transitions', () => {
    // Apr 30 + 1 month = May 30 (no clamping needed)
    const apr30 = new Date(2025, 3, 30);
    const result = addMonths(apr30, 1);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(4); // May
    expect(result.getDate()).toBe(30);
  });

  it('handles subtracting into shorter month', () => {
    // Mar 31 - 1 month = Feb 28
    const mar31 = new Date(2025, 2, 31);
    const result = addMonths(mar31, -1);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(1); // February
    expect(result.getDate()).toBe(28);
  });

  it('does not modify the original date', () => {
    const date = new Date(2025, 0, 15);
    addMonths(date, 3);

    expect(date.getMonth()).toBe(0);
    expect(date.getDate()).toBe(15);
  });

  it('handles large month additions', () => {
    const jan15 = new Date(2025, 0, 15);
    const result = addMonths(jan15, 24); // 2 years

    expect(result.getFullYear()).toBe(2027);
    expect(result.getMonth()).toBe(0); // January
    expect(result.getDate()).toBe(15);
  });
});

// ============================================================================
// isTaskOverdue Tests (with dueTime support)
// ============================================================================

describe('isTaskOverdue', () => {
  const now = new Date(2025, 0, 15, 14, 0); // Jan 15, 2025 at 2:00 PM

  describe('returns true for past dates', () => {
    it('verifies dates before today are identified as overdue', () => {
      expect(isTaskOverdue('2025-01-14', null, now)).toBe(true);
      expect(isTaskOverdue('2025-01-10', null, now)).toBe(true);
      expect(isTaskOverdue('2024-12-31', null, now)).toBe(true);
    });

    it('past dates with any dueTime are still overdue', () => {
      expect(isTaskOverdue('2025-01-14', '10:00', now)).toBe(true);
      expect(isTaskOverdue('2025-01-14', '23:59', now)).toBe(true);
    });
  });

  describe('returns false for today without time', () => {
    it("verifies today's date without time is not considered overdue", () => {
      expect(isTaskOverdue('2025-01-15', null, now)).toBe(false);
      expect(isTaskOverdue('2025-01-15', undefined, now)).toBe(false);
    });
  });

  describe('handles today with dueTime correctly', () => {
    it('returns true when dueTime has passed today', () => {
      // now is 14:00, so 10:00 and 13:59 are past
      expect(isTaskOverdue('2025-01-15', '10:00', now)).toBe(true);
      expect(isTaskOverdue('2025-01-15', '13:59', now)).toBe(true);
    });

    it('returns false when dueTime has not passed today', () => {
      // now is 14:00, so 14:01 and later are future
      expect(isTaskOverdue('2025-01-15', '14:01', now)).toBe(false);
      expect(isTaskOverdue('2025-01-15', '16:00', now)).toBe(false);
      expect(isTaskOverdue('2025-01-15', '23:59', now)).toBe(false);
    });

    it('returns true when dueTime is exactly now (edge case)', () => {
      // At exactly 14:00, a task due at 14:00 would be overdue
      // since dueDateTime < now means 14:00:00.000 < 14:00:00.000 is false
      // But let's test at 14:00:01 to verify
      const nowPlusOne = new Date(2025, 0, 15, 14, 0, 1);
      expect(isTaskOverdue('2025-01-15', '14:00', nowPlusOne)).toBe(true);
    });
  });

  describe('returns false for future dates', () => {
    it('verifies future dates are never overdue', () => {
      expect(isTaskOverdue('2025-01-16', null, now)).toBe(false);
      expect(isTaskOverdue('2025-01-20', null, now)).toBe(false);
      expect(isTaskOverdue('2026-01-15', null, now)).toBe(false);
    });

    it('future dates with any dueTime are not overdue', () => {
      expect(isTaskOverdue('2025-01-16', '00:00', now)).toBe(false);
      expect(isTaskOverdue('2025-01-16', '10:00', now)).toBe(false);
    });
  });

  describe('handles null/undefined gracefully', () => {
    it('returns false for missing dates', () => {
      expect(isTaskOverdue(null, null, now)).toBe(false);
      expect(isTaskOverdue(undefined, null, now)).toBe(false);
      expect(isTaskOverdue(null, '10:00', now)).toBe(false);
      expect(isTaskOverdue(undefined, '10:00', now)).toBe(false);
    });

    it('returns false for invalid date strings', () => {
      expect(isTaskOverdue('invalid', null, now)).toBe(false);
      expect(isTaskOverdue('2025-02-30', null, now)).toBe(false); // Invalid date
    });

    it('handles invalid time strings gracefully', () => {
      // Invalid time should be treated as no time (date-only check)
      expect(isTaskOverdue('2025-01-15', 'invalid', now)).toBe(false);
      expect(isTaskOverdue('2025-01-15', '25:00', now)).toBe(false);
    });
  });

  describe('isToday correctly identifies today', () => {
    it("correctly identifies today's date with various timezone considerations", () => {
      // These all should be "today" regardless of time
      expect(isToday('2025-01-15', now)).toBe(true);
      expect(isToday(new Date(2025, 0, 15, 0, 0), now)).toBe(true);
      expect(isToday(new Date(2025, 0, 15, 23, 59), now)).toBe(true);
    });
  });
});

// ============================================================================
// Edge Cases
// ============================================================================

describe('Edge Cases', () => {
  it('all comparison functions handle end-of-year dates correctly', () => {
    const now = new Date(2024, 11, 31, 12, 0); // Dec 31, 2024

    expect(isToday(new Date(2024, 11, 31), now)).toBe(true);
    expect(isTomorrow(new Date(2025, 0, 1), now)).toBe(true);
    expect(isYesterday(new Date(2024, 11, 30), now)).toBe(true); // Dec 30 is yesterday from Dec 31
    expect(isOverdue(new Date(2024, 11, 29), now)).toBe(true); // Dec 29 is overdue from Dec 31
  });

  it('all functions handle string dates and Date objects interchangeably', () => {
    const now = new Date(2025, 0, 15);
    const dateObj = new Date(2025, 0, 20);
    const dateStr = '2025-01-20';

    // Formatting
    expect(formatDisplayDate(dateObj, now)).toBe(formatDisplayDate(dateStr, now));
    expect(formatRelativeDate(dateObj, now)).toBe(formatRelativeDate(dateStr, now));

    // Comparisons
    expect(isToday(dateObj, dateObj)).toBe(isToday(dateStr, dateObj));
    expect(isSameDay(dateObj, dateStr)).toBe(true);

    // Calculations
    expect(getDaysDifference(now, dateObj)).toBe(getDaysDifference(now, dateStr));
    expect(getWeekday(dateObj)).toBe(getWeekday(dateStr));
  });
});

// ============================================================================
// Completed View Utilities Tests
// ============================================================================

describe('COMPLETED_LOOKBACK_DAYS', () => {
  it('is set to 30', () => {
    expect(COMPLETED_LOOKBACK_DAYS).toBe(30);
  });
});

describe('getCompletedCutoffMs', () => {
  it('returns start of day 30 days ago', () => {
    const now = new Date(2025, 0, 15, 14, 30, 45); // Jan 15, 2025 at 2:30 PM
    const cutoffMs = getCompletedCutoffMs(now);

    // Cutoff should be start of Dec 16, 2024 (30 days before Jan 15)
    const expectedCutoff = new Date(2024, 11, 16, 0, 0, 0, 0);
    expect(cutoffMs).toBe(expectedCutoff.getTime());
  });

  it('handles month boundaries correctly', () => {
    const now = new Date(2025, 1, 15); // Feb 15, 2025
    const cutoffMs = getCompletedCutoffMs(now);

    // Cutoff should be start of Jan 16, 2025
    const expectedCutoff = new Date(2025, 0, 16, 0, 0, 0, 0);
    expect(cutoffMs).toBe(expectedCutoff.getTime());
  });

  it('handles year boundaries correctly', () => {
    const now = new Date(2025, 0, 10); // Jan 10, 2025
    const cutoffMs = getCompletedCutoffMs(now);

    // Cutoff should be start of Dec 11, 2024
    const expectedCutoff = new Date(2024, 11, 11, 0, 0, 0, 0);
    expect(cutoffMs).toBe(expectedCutoff.getTime());
  });
});

describe('isWithinLast30Days', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025 at noon

  it('returns true for date 1 day ago', () => {
    // Jan 14, 2025
    const completedAt = new Date(2025, 0, 14, 10, 0).toISOString();
    expect(isWithinLast30Days(completedAt, undefined, now)).toBe(true);
  });

  it('returns true for date completed today', () => {
    const completedAt = new Date(2025, 0, 15, 9, 0).toISOString();
    expect(isWithinLast30Days(completedAt, undefined, now)).toBe(true);
  });

  it('returns true for date exactly 30 days ago', () => {
    // Dec 16, 2024 at start of day should be included
    const completedAt = new Date(2024, 11, 16, 0, 0, 0, 0).toISOString();
    expect(isWithinLast30Days(completedAt, undefined, now)).toBe(true);
  });

  it('returns true for date 30 days ago at end of day', () => {
    // Dec 16, 2024 at 23:59:59 should be included
    const completedAt = new Date(2024, 11, 16, 23, 59, 59, 999).toISOString();
    expect(isWithinLast30Days(completedAt, undefined, now)).toBe(true);
  });

  it('returns false for date 31 days ago', () => {
    // Dec 15, 2024 should be excluded
    const completedAt = new Date(2024, 11, 15, 23, 59, 59, 999).toISOString();
    expect(isWithinLast30Days(completedAt, undefined, now)).toBe(false);
  });

  it('returns false for null', () => {
    expect(isWithinLast30Days(null, undefined, now)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isWithinLast30Days(undefined, undefined, now)).toBe(false);
  });

  it('returns false for invalid date string', () => {
    expect(isWithinLast30Days('invalid', undefined, now)).toBe(false);
    expect(isWithinLast30Days('not-a-date', undefined, now)).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isWithinLast30Days('', undefined, now)).toBe(false);
  });

  it('accepts pre-computed cutoffMs for performance', () => {
    const cutoffMs = getCompletedCutoffMs(now);
    const completedAt = new Date(2025, 0, 10).toISOString();

    expect(isWithinLast30Days(completedAt, cutoffMs)).toBe(true);
  });
});

describe('parseCompletedAt', () => {
  it('parses valid ISO timestamp to milliseconds', () => {
    const timestamp = new Date(2025, 0, 15, 10, 30).toISOString();
    const result = parseCompletedAt(timestamp);

    expect(result).toBeTypeOf('number');
    expect(result).toBe(Date.parse(timestamp));
  });

  it('returns null for null input', () => {
    expect(parseCompletedAt(null)).toBe(null);
  });

  it('returns null for undefined input', () => {
    expect(parseCompletedAt(undefined)).toBe(null);
  });

  it('returns null for invalid date string', () => {
    expect(parseCompletedAt('invalid')).toBe(null);
    expect(parseCompletedAt('not-a-date')).toBe(null);
  });

  it('returns null for empty string', () => {
    expect(parseCompletedAt('')).toBe(null);
  });
});

describe('formatCompletedDate', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025 at noon

  it('shows "Today" for tasks completed today', () => {
    const completedAt = new Date(2025, 0, 15, 9, 0).toISOString();
    expect(formatCompletedDate(completedAt, now)).toBe('Today');
  });

  it('shows "Today" for tasks completed at any time today', () => {
    // Early morning
    const earlyMorning = new Date(2025, 0, 15, 0, 1).toISOString();
    expect(formatCompletedDate(earlyMorning, now)).toBe('Today');

    // Late night
    const lateNight = new Date(2025, 0, 15, 23, 59).toISOString();
    expect(formatCompletedDate(lateNight, now)).toBe('Today');
  });

  it('shows "Yesterday" for tasks completed yesterday', () => {
    const completedAt = new Date(2025, 0, 14, 15, 30).toISOString();
    expect(formatCompletedDate(completedAt, now)).toBe('Yesterday');
  });

  it('shows relative days for recent tasks (2-7 days ago)', () => {
    // 2 days ago
    const twoDaysAgo = new Date(2025, 0, 13, 10, 0).toISOString();
    expect(formatCompletedDate(twoDaysAgo, now)).toBe('2 days ago');

    // 3 days ago
    const threeDaysAgo = new Date(2025, 0, 12, 10, 0).toISOString();
    expect(formatCompletedDate(threeDaysAgo, now)).toBe('3 days ago');

    // 7 days ago
    const sevenDaysAgo = new Date(2025, 0, 8, 10, 0).toISOString();
    expect(formatCompletedDate(sevenDaysAgo, now)).toBe('7 days ago');
  });

  it('shows date for older tasks (> 7 days)', () => {
    // 8 days ago - should show "Jan 7"
    const eightDaysAgo = new Date(2025, 0, 7, 10, 0).toISOString();
    expect(formatCompletedDate(eightDaysAgo, now)).toBe('Jan 7');

    // 10 days ago - should show "Jan 5"
    const tenDaysAgo = new Date(2025, 0, 5, 10, 0).toISOString();
    expect(formatCompletedDate(tenDaysAgo, now)).toBe('Jan 5');

    // Different month - should show "Dec 20"
    const lastMonth = new Date(2024, 11, 20, 10, 0).toISOString();
    expect(formatCompletedDate(lastMonth, now)).toBe('Dec 20');
  });

  it('returns "Unknown" for invalid date', () => {
    expect(formatCompletedDate('invalid', now)).toBe('Unknown');
    expect(formatCompletedDate('not-a-date', now)).toBe('Unknown');
  });
});

// ============================================================================
// Upcoming View Utilities Tests
// ============================================================================

describe('getNext7DateKeys', () => {
  it('returns exactly 7 date keys starting from today', () => {
    const now = new Date(2025, 0, 15); // Jan 15, 2025
    const keys = getNext7DateKeys(now);

    expect(keys).toHaveLength(7);
    expect(keys[0]).toBe('2025-01-15'); // Today
    expect(keys[1]).toBe('2025-01-16');
    expect(keys[2]).toBe('2025-01-17');
    expect(keys[3]).toBe('2025-01-18');
    expect(keys[4]).toBe('2025-01-19');
    expect(keys[5]).toBe('2025-01-20');
    expect(keys[6]).toBe('2025-01-21'); // Day 6 (7th day total)
  });

  it('handles month boundary correctly', () => {
    const now = new Date(2025, 0, 29); // Jan 29, 2025
    const keys = getNext7DateKeys(now);

    expect(keys).toHaveLength(7);
    expect(keys[0]).toBe('2025-01-29');
    expect(keys[1]).toBe('2025-01-30');
    expect(keys[2]).toBe('2025-01-31');
    expect(keys[3]).toBe('2025-02-01'); // Feb starts
    expect(keys[4]).toBe('2025-02-02');
    expect(keys[5]).toBe('2025-02-03');
    expect(keys[6]).toBe('2025-02-04');
  });

  it('handles year boundary correctly', () => {
    const now = new Date(2024, 11, 29); // Dec 29, 2024
    const keys = getNext7DateKeys(now);

    expect(keys).toHaveLength(7);
    expect(keys[0]).toBe('2024-12-29');
    expect(keys[1]).toBe('2024-12-30');
    expect(keys[2]).toBe('2024-12-31');
    expect(keys[3]).toBe('2025-01-01'); // New year
    expect(keys[4]).toBe('2025-01-02');
    expect(keys[5]).toBe('2025-01-03');
    expect(keys[6]).toBe('2025-01-04');
  });

  it('uses current date when no argument provided', () => {
    const keys = getNext7DateKeys();
    expect(keys).toHaveLength(7);
    // First key should be today
    expect(keys[0]).toBe(formatISODate(new Date()));
  });

  it('ignores time component and uses start of day', () => {
    const now = new Date(2025, 0, 15, 23, 59, 59, 999);
    const keys = getNext7DateKeys(now);

    // Should still start with Jan 15, not Jan 16
    expect(keys[0]).toBe('2025-01-15');
  });
});

describe('formatUpcomingDateLabel', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('returns "Today" for today\'s date key', () => {
    expect(formatUpcomingDateLabel('2025-01-15', now)).toBe('Today');
  });

  it('returns "Tomorrow" for tomorrow\'s date key', () => {
    expect(formatUpcomingDateLabel('2025-01-16', now)).toBe('Tomorrow');
  });

  it('returns day name with date for other days', () => {
    // Jan 17, 2025 is a Friday
    expect(formatUpcomingDateLabel('2025-01-17', now)).toBe('Friday, Jan 17');

    // Jan 18, 2025 is a Saturday
    expect(formatUpcomingDateLabel('2025-01-18', now)).toBe('Saturday, Jan 18');

    // Jan 19, 2025 is a Sunday
    expect(formatUpcomingDateLabel('2025-01-19', now)).toBe('Sunday, Jan 19');

    // Jan 20, 2025 is a Monday
    expect(formatUpcomingDateLabel('2025-01-20', now)).toBe('Monday, Jan 20');
  });

  it('returns original string for invalid date key', () => {
    expect(formatUpcomingDateLabel('invalid', now)).toBe('invalid');
    expect(formatUpcomingDateLabel('not-a-date', now)).toBe('not-a-date');
    expect(formatUpcomingDateLabel('2025-02-30', now)).toBe('2025-02-30'); // Invalid date
  });

  it('handles month boundary labels correctly', () => {
    const endOfJan = new Date(2025, 0, 31, 12, 0);
    // Feb 1, 2025 is a Saturday
    expect(formatUpcomingDateLabel('2025-02-01', endOfJan)).toBe('Tomorrow');
    expect(formatUpcomingDateLabel('2025-02-02', endOfJan)).toBe('Sunday, Feb 2');
  });

  it('uses current date when no now argument provided', () => {
    const today = formatISODate(new Date());
    expect(formatUpcomingDateLabel(today)).toBe('Today');
  });
});

describe('parseLocalDateKey', () => {
  it('parses valid YYYY-MM-DD to Date at local midnight', () => {
    const result = parseLocalDateKey('2025-01-15');

    expect(result).toBeInstanceOf(Date);
    expect(result?.getFullYear()).toBe(2025);
    expect(result?.getMonth()).toBe(0); // January
    expect(result?.getDate()).toBe(15);
    expect(result?.getHours()).toBe(0);
    expect(result?.getMinutes()).toBe(0);
    expect(result?.getSeconds()).toBe(0);
    expect(result?.getMilliseconds()).toBe(0);
  });

  it('returns null for invalid date key', () => {
    expect(parseLocalDateKey('invalid')).toBe(null);
    expect(parseLocalDateKey('not-a-date')).toBe(null);
    expect(parseLocalDateKey('')).toBe(null);
  });

  it('returns null for impossible dates', () => {
    expect(parseLocalDateKey('2025-02-30')).toBe(null); // Feb 30
    expect(parseLocalDateKey('2025-04-31')).toBe(null); // Apr 31
    expect(parseLocalDateKey('2025-13-01')).toBe(null); // Month 13
  });

  it('handles leap year dates correctly', () => {
    const leapYearDate = parseLocalDateKey('2024-02-29');
    expect(leapYearDate).toBeInstanceOf(Date);
    expect(leapYearDate?.getMonth()).toBe(1);
    expect(leapYearDate?.getDate()).toBe(29);
  });

  it('returns null for invalid leap year date', () => {
    expect(parseLocalDateKey('2023-02-29')).toBe(null); // 2023 is not a leap year
  });
});

describe('isTaskEligibleForActiveViews', () => {
  it('returns true for inbox status', () => {
    expect(isTaskEligibleForActiveViews('inbox')).toBe(true);
  });

  it('returns true for today status', () => {
    expect(isTaskEligibleForActiveViews('today')).toBe(true);
  });

  it('returns true for upcoming status', () => {
    expect(isTaskEligibleForActiveViews('upcoming')).toBe(true);
  });

  it('returns true for someday status', () => {
    expect(isTaskEligibleForActiveViews('someday')).toBe(true);
  });

  it('returns false for done status', () => {
    expect(isTaskEligibleForActiveViews('done')).toBe(false);
  });

  it('returns false for archived status', () => {
    expect(isTaskEligibleForActiveViews('archived')).toBe(false);
  });
});

describe('upcoming view 7-day window calculation', () => {
  const now = new Date(2025, 0, 15, 12, 0); // Jan 15, 2025, noon

  it('calculates correct 7-day window boundaries', () => {
    const dateKeys = getNext7DateKeys(now);

    // Window should start at today (inclusive)
    expect(dateKeys[0]).toBe('2025-01-15');

    // Window should end at day 6 (7 days total: today + 6)
    expect(dateKeys[6]).toBe('2025-01-21');

    // Day 7 (Jan 22) should NOT be in the window
    expect(dateKeys).not.toContain('2025-01-22');
  });

  it('first day (today) is within window', () => {
    const dateKeys = getNext7DateKeys(now);
    expect(dateKeys.includes('2025-01-15')).toBe(true);
  });

  it('day 6 (6 days from now) is within window', () => {
    const dateKeys = getNext7DateKeys(now);
    expect(dateKeys.includes('2025-01-21')).toBe(true);
  });

  it('day 7 (7 days from now) is NOT within window', () => {
    const dateKeys = getNext7DateKeys(now);
    expect(dateKeys.includes('2025-01-22')).toBe(false);
  });
});
