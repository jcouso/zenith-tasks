// src/lib/utils/recurrence.ts

/**
 * Recurrence calculation utilities for TaskFlow Pro.
 * Calculates next occurrence dates for daily, weekly, and monthly recurrence patterns.
 * All functions accept and return dates in YYYY-MM-DD format (ISO date-only string).
 */

import type {
  RecurrenceRule,
  DailyRecurrence,
  WeeklyRecurrence,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  DayOfWeek,
  WeekOrdinal,
} from '@/types/recurrence';
import { parseISODate, formatISODate, addDays, addMonths, getDaysInMonth } from './dates';

// ============================================================================
// Internal Mappings
// ============================================================================

/** Map string day names to JavaScript day numbers (Sunday = 0) */
const DAY_OF_WEEK_MAP: Record<DayOfWeek, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

/** Map WeekOrdinal to numeric value (1-4 for first-fourth, -1 for last) */
const WEEK_ORDINAL_MAP: Record<WeekOrdinal, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  last: -1,
};

/** Valid days of week for validation */
const VALID_DAYS: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

/** Valid week ordinals for validation */
const VALID_ORDINALS: WeekOrdinal[] = ['first', 'second', 'third', 'fourth', 'last'];

// ============================================================================
// Daily Recurrence
// ============================================================================

/**
 * Calculates the next occurrence for a daily recurrence pattern.
 *
 * @param rule - Daily recurrence rule
 * @param fromDate - Starting date in YYYY-MM-DD format
 * @returns Next occurrence date in YYYY-MM-DD format
 * @throws Error if fromDate is invalid
 */
function getNextDailyOccurrence(rule: DailyRecurrence, fromDate: string): string {
  const date = parseISODate(fromDate);
  if (!date) {
    throw new Error(`Invalid date format: ${fromDate}. Expected YYYY-MM-DD.`);
  }

  const next = addDays(date, rule.interval);
  return formatISODate(next);
}

// ============================================================================
// Weekly Recurrence
// ============================================================================

/**
 * Calculates the next occurrence for a weekly recurrence pattern.
 * Returns the next valid day strictly after fromDate.
 *
 * Algorithm:
 * 1. Check if there's a valid day later in the current week
 * 2. If not, advance to the start of the next week cycle (considering interval)
 * 3. Return the first valid day in that target week
 *
 * @param rule - Weekly recurrence rule
 * @param fromDate - Starting date in YYYY-MM-DD format
 * @returns Next occurrence date in YYYY-MM-DD format
 * @throws Error if fromDate is invalid or daysOfWeek is empty
 */
function getNextWeeklyOccurrence(rule: WeeklyRecurrence, fromDate: string): string {
  if (rule.daysOfWeek.length === 0) {
    throw new Error('Weekly recurrence must have at least one day specified');
  }

  const date = parseISODate(fromDate);
  if (!date) {
    throw new Error(`Invalid date format: ${fromDate}. Expected YYYY-MM-DD.`);
  }

  const currentDayNum = date.getDay(); // 0 = Sunday, 6 = Saturday
  const validDays = rule.daysOfWeek.map((d) => DAY_OF_WEEK_MAP[d]).sort((a, b) => a - b);

  // Find next valid day strictly after current day in same week
  const nextInWeek = validDays.find((d) => d > currentDayNum);
  if (nextInWeek !== undefined) {
    return formatISODate(addDays(date, nextInWeek - currentDayNum));
  }

  // No valid day remaining in current week
  // Roll to next week cycle: days until next Sunday + (interval-1)*7 + first valid day
  const daysUntilSunday = 7 - currentDayNum;
  const weeksToSkip = (rule.interval - 1) * 7;
  const firstValidDay = validDays[0] ?? 0; // Safe fallback, though we've already validated length > 0
  const targetDate = addDays(date, daysUntilSunday + weeksToSkip + firstValidDay);
  return formatISODate(targetDate);
}

// ============================================================================
// Monthly By-Date Recurrence
// ============================================================================

/**
 * Calculates the next occurrence for a monthly by-date recurrence pattern.
 * Handles day overflow by clamping to the last day of the target month.
 *
 * @param rule - Monthly by-date recurrence rule
 * @param fromDate - Starting date in YYYY-MM-DD format
 * @returns Next occurrence date in YYYY-MM-DD format
 * @throws Error if fromDate is invalid
 */
function getNextMonthlyByDate(rule: MonthlyByDateRecurrence, fromDate: string): string {
  const date = parseISODate(fromDate);
  if (!date) {
    throw new Error(`Invalid date format: ${fromDate}. Expected YYYY-MM-DD.`);
  }

  const targetDate = addMonths(date, rule.interval);
  const targetYear = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth() + 1; // 1-indexed for getDaysInMonth
  const daysInMonth = getDaysInMonth(targetYear, targetMonth);

  if (rule.dayOfMonth === 'last') {
    targetDate.setDate(daysInMonth);
  } else {
    // Clamp to last day of month if dayOfMonth exceeds available days
    targetDate.setDate(Math.min(rule.dayOfMonth, daysInMonth));
  }

  return formatISODate(targetDate);
}

// ============================================================================
// Monthly By-Weekday Recurrence
// ============================================================================

/**
 * Finds the nth occurrence of a specific weekday in a month.
 *
 * @param year - Full year (e.g., 2025)
 * @param month - Month (1-indexed: 1 = January)
 * @param n - Which occurrence (1-4 for first-fourth, -1 for last)
 * @param dayOfWeek - Day of week number (0 = Sunday, 6 = Saturday)
 * @returns Date if found, null if nth occurrence doesn't exist in the month
 */
function getNthWeekdayOfMonth(
  year: number,
  month: number,
  n: number,
  dayOfWeek: number
): Date | null {
  const daysInMonth = getDaysInMonth(year, month);

  if (n === -1) {
    // Last occurrence: start from end of month, work backwards
    for (let d = daysInMonth; d >= 1; d--) {
      const date = new Date(year, month - 1, d);
      if (date.getDay() === dayOfWeek) {
        return date;
      }
    }
    return null;
  }

  // Find nth occurrence (1-4)
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month - 1, d);
    if (date.getDay() === dayOfWeek) {
      count++;
      if (count === n) {
        return date;
      }
    }
  }

  // nth occurrence doesn't exist in this month (e.g., 5th Monday)
  return null;
}

/**
 * Calculates the next occurrence for a monthly by-weekday recurrence pattern.
 * When the nth weekday doesn't exist in the target month, continues to
 * the next valid month (at the specified interval).
 *
 * @param rule - Monthly by-weekday recurrence rule
 * @param fromDate - Starting date in YYYY-MM-DD format
 * @returns Next occurrence date in YYYY-MM-DD format
 * @throws Error if fromDate is invalid or no valid occurrence found within 12 months
 */
function getNextMonthlyByWeekday(rule: MonthlyByWeekdayRecurrence, fromDate: string): string {
  const date = parseISODate(fromDate);
  if (!date) {
    throw new Error(`Invalid date format: ${fromDate}. Expected YYYY-MM-DD.`);
  }

  const dayNum = DAY_OF_WEEK_MAP[rule.dayOfWeek];
  const n = WEEK_ORDINAL_MAP[rule.weekOrdinal];

  let targetDate = addMonths(date, rule.interval);
  let attempts = 0;
  const maxAttempts = 12; // Safety limit to prevent infinite loops

  while (attempts < maxAttempts) {
    const result = getNthWeekdayOfMonth(
      targetDate.getFullYear(),
      targetDate.getMonth() + 1, // 1-indexed
      n,
      dayNum
    );

    if (result) {
      return formatISODate(result);
    }

    // Nth weekday doesn't exist in this month, try next interval
    targetDate = addMonths(targetDate, rule.interval);
    attempts++;
  }

  throw new Error(
    `Could not find valid occurrence of ${rule.weekOrdinal} ${rule.dayOfWeek} within ${String(maxAttempts)} months`
  );
}

// ============================================================================
// Main Entry Point
// ============================================================================

/**
 * Calculates the next occurrence date for any recurrence rule.
 * Returns a date strictly after fromDate.
 *
 * @param rule - Recurrence rule (daily, weekly, monthly-date, monthly-weekday, or custom)
 * @param fromDate - Starting date in YYYY-MM-DD format
 * @returns Next occurrence date in YYYY-MM-DD format
 * @throws Error if rule type is unknown, custom, or if fromDate is invalid
 *
 * @example
 * ```typescript
 * // Daily every 2 days
 * getNextOccurrence({ type: 'daily', interval: 2 }, '2025-01-15')
 * // Returns: '2025-01-17'
 *
 * // Weekly on Monday and Wednesday
 * getNextOccurrence({ type: 'weekly', interval: 1, daysOfWeek: ['monday', 'wednesday'] }, '2025-01-15')
 * // Returns: '2025-01-20' (Wednesday Jan 15 -> next Monday Jan 20)
 *
 * // Monthly on the 15th
 * getNextOccurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 15 }, '2025-01-15')
 * // Returns: '2025-02-15'
 *
 * // Monthly on the last day
 * getNextOccurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 'last' }, '2025-01-31')
 * // Returns: '2025-02-28'
 *
 * // Monthly on the first Monday
 * getNextOccurrence({ type: 'monthly-weekday', interval: 1, weekOrdinal: 'first', dayOfWeek: 'monday' }, '2025-01-06')
 * // Returns: '2025-02-03'
 * ```
 */
export function getNextOccurrence(rule: RecurrenceRule, fromDate: string): string {
  switch (rule.type) {
    case 'daily':
      return getNextDailyOccurrence(rule, fromDate);
    case 'weekly':
      return getNextWeeklyOccurrence(rule, fromDate);
    case 'monthly-date':
      return getNextMonthlyByDate(rule, fromDate);
    case 'monthly-weekday':
      return getNextMonthlyByWeekday(rule, fromDate);
    case 'custom':
      throw new Error('Custom cron-based recurrence is not yet implemented');
    default:
      throw new Error(`Unknown recurrence type: ${(rule as RecurrenceRule).type}`);
  }
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validates that a value is a valid recurrence rule.
 * Type guard function for runtime validation.
 *
 * @param rule - Value to validate
 * @returns true if rule is a valid RecurrenceRule
 *
 * @example
 * ```typescript
 * const input = JSON.parse(userInput);
 * if (validateRecurrenceRule(input)) {
 *   // input is typed as RecurrenceRule
 *   const next = getNextOccurrence(input, '2025-01-15');
 * }
 * ```
 */
export function validateRecurrenceRule(rule: unknown): rule is RecurrenceRule {
  if (!rule || typeof rule !== 'object') return false;

  const r = rule as Record<string, unknown>;

  // All recurrence rules except custom must have a positive integer interval
  if (r.type !== 'custom') {
    if (typeof r.interval !== 'number' || r.interval < 1 || !Number.isInteger(r.interval)) {
      return false;
    }
  }

  switch (r.type) {
    case 'daily':
      return true;

    case 'weekly': {
      if (!Array.isArray(r.daysOfWeek) || r.daysOfWeek.length === 0) return false;
      return r.daysOfWeek.every((d: unknown) => VALID_DAYS.includes(d as DayOfWeek));
    }

    case 'monthly-date': {
      const day = r.dayOfMonth;
      return (
        day === 'last' ||
        (typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 31)
      );
    }

    case 'monthly-weekday': {
      return (
        VALID_ORDINALS.includes(r.weekOrdinal as WeekOrdinal) &&
        VALID_DAYS.includes(r.dayOfWeek as DayOfWeek)
      );
    }

    case 'custom':
      return typeof r.cronExpression === 'string' && r.cronExpression.length > 0;

    default:
      return false;
  }
}

// ============================================================================
// Description
// ============================================================================

/**
 * Generates an ordinal suffix for a number (1st, 2nd, 3rd, etc.).
 */
function ordinal(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  const suffix = suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0] ?? 'th';
  return String(n) + suffix;
}

/**
 * Generates a human-readable description of a recurrence rule.
 *
 * @param rule - Recurrence rule to describe
 * @returns Human-readable description string
 *
 * @example
 * ```typescript
 * describeRecurrence({ type: 'daily', interval: 1 })
 * // Returns: 'Every day'
 *
 * describeRecurrence({ type: 'daily', interval: 3 })
 * // Returns: 'Every 3 days'
 *
 * describeRecurrence({ type: 'weekly', interval: 1, daysOfWeek: ['monday', 'wednesday', 'friday'] })
 * // Returns: 'Every week on Mon, Wed, Fri'
 *
 * describeRecurrence({ type: 'monthly-date', interval: 1, dayOfMonth: 15 })
 * // Returns: 'Monthly on the 15th'
 *
 * describeRecurrence({ type: 'monthly-date', interval: 2, dayOfMonth: 'last' })
 * // Returns: 'Every 2 months on the last day'
 *
 * describeRecurrence({ type: 'monthly-weekday', interval: 1, weekOrdinal: 'first', dayOfWeek: 'monday' })
 * // Returns: 'Monthly on the first Monday'
 * ```
 */
export function describeRecurrence(rule: RecurrenceRule): string {
  switch (rule.type) {
    case 'daily':
      return rule.interval === 1 ? 'Every day' : `Every ${String(rule.interval)} days`;

    case 'weekly': {
      // Format day names: 'monday' -> 'Mon'
      const days = rule.daysOfWeek.map((d) => d.charAt(0).toUpperCase() + d.slice(1, 3)).join(', ');
      const freq = rule.interval === 1 ? 'Every week' : `Every ${String(rule.interval)} weeks`;
      return `${freq} on ${days}`;
    }

    case 'monthly-date': {
      const freq = rule.interval === 1 ? 'Monthly' : `Every ${String(rule.interval)} months`;
      if (rule.dayOfMonth === 'last') {
        return `${freq} on the last day`;
      }
      return `${freq} on the ${ordinal(rule.dayOfMonth)}`;
    }

    case 'monthly-weekday': {
      const freq = rule.interval === 1 ? 'Monthly' : `Every ${String(rule.interval)} months`;
      const dayName = rule.dayOfWeek.charAt(0).toUpperCase() + rule.dayOfWeek.slice(1);
      return `${freq} on the ${rule.weekOrdinal} ${dayName}`;
    }

    case 'custom':
      return `Custom: ${rule.cronExpression}`;
  }
}
