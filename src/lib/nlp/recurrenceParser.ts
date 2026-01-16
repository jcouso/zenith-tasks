// src/lib/nlp/recurrenceParser.ts
// NLP Recurrence Parser for natural language recurrence expressions

import type {
  RecurrenceRule,
  DailyRecurrence,
  WeeklyRecurrence,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  DayOfWeek,
  WeekOrdinal,
} from '@/types';
import type { Span } from './types';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Result of parsing a recurrence expression from natural language text
 */
export interface RecurrenceParseResult {
  /** The parsed recurrence rule */
  rule: RecurrenceRule;
  /** Character positions of the matched text in the original input */
  span: Span;
}

// ============================================================================
// Constants and Mappings
// ============================================================================

/** Maximum input length to prevent regex performance issues */
const MAX_INPUT_LENGTH = 500;

/**
 * Map input strings to DayOfWeek type (matches src/types/recurrence.ts)
 * Supports full names and common abbreviations
 */
const DAY_NAME_MAP: Record<string, DayOfWeek> = {
  sunday: 'sunday',
  sun: 'sunday',
  monday: 'monday',
  mon: 'monday',
  tuesday: 'tuesday',
  tue: 'tuesday',
  tues: 'tuesday',
  wednesday: 'wednesday',
  wed: 'wednesday',
  thursday: 'thursday',
  thu: 'thursday',
  thur: 'thursday',
  thurs: 'thursday',
  friday: 'friday',
  fri: 'friday',
  saturday: 'saturday',
  sat: 'saturday',
};

/**
 * Canonical day order for sorting (Sunday = 0 through Saturday = 6)
 */
const DAY_ORDER: Record<DayOfWeek, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

/**
 * Map ordinal words to WeekOrdinal type
 */
const ORDINAL_MAP: Record<string, WeekOrdinal> = {
  first: 'first',
  '1st': 'first',
  second: 'second',
  '2nd': 'second',
  third: 'third',
  '3rd': 'third',
  fourth: 'fourth',
  '4th': 'fourth',
  last: 'last',
};

// ============================================================================
// Regex Patterns (non-anchored for extraction)
// ============================================================================

// Daily patterns
const DAILY_SIMPLE = /\b(every\s*day|daily)\b/i;
const DAILY_INTERVAL = /\bevery\s+(\d+)\s+days?\b/i;
const DAILY_OTHER = /\bevery\s+other\s+day\b/i;

// Weekly patterns
const WEEKLY_SIMPLE = /\b(weekly|every\s+week)\b/i;
const WEEKLY_INTERVAL = /\bevery\s+(\d+|other)\s+weeks?\b/i;
// Capture day names pattern (used for restrictive matching)
const DAY_NAMES_PATTERN =
  '(?:mon|tue|tues|wed|thur|thurs|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday)';
// Weekly on specific days - only captures valid day names separated by comma or "and"
const WEEKLY_ON_DAYS = new RegExp(
  `\\b(?:weekly|every(?:\\s+(?:\\d+|other))?\\s+weeks?)\\s+on\\s+(${DAY_NAMES_PATTERN}(?:(?:\\s*,\\s*|\\s+and\\s+)${DAY_NAMES_PATTERN})*)\\b`,
  'i'
);
const EVERY_DAY_LIST =
  /\bevery\s+((?:(?:mon|tue|tues|wed|thur|thurs|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:\s*,\s*|\s+and\s+|\s+)?)+)\b/i;
const EVERY_SINGLE_DAY =
  /\bevery\s+(mon|tue|tues|wed|thur|thurs|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

// Monthly patterns
const MONTHLY_SIMPLE = /\b(monthly|every\s+month)\b/i;
const MONTHLY_INTERVAL = /\bevery\s+(\d+)\s+months?\b/i;
const MONTHLY_DAY = /\bmonthly\s+on\s+the\s+(\d{1,2})(?:st|nd|rd|th)?\b/i;
const MONTHLY_LAST = /\bmonthly\s+on\s+the\s+last\s+day\b/i;
const MONTHLY_WEEKDAY =
  /\bmonthly\s+on\s+the\s+(first|second|third|fourth|last|1st|2nd|3rd|4th)\s+(mon|tue|tues|wed|thur|thurs|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

// Pattern to detect "monthly on the ..." that failed validation (prevents fallback to simple)
const MONTHLY_ON_PREFIX = /\bmonthly\s+on\s+the\s+/i;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Normalize input: trim, collapse whitespace, lowercase, strip trailing punctuation
 */
function normalizeInput(input: string): string {
  return input
    .slice(0, MAX_INPUT_LENGTH)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!?]+$/, '')
    .trim();
}

/**
 * Parse a comma/and-separated list of day names into DayOfWeek array
 * Returns null if any day name is invalid
 */
function parseDayList(dayListStr: string): DayOfWeek[] | null {
  // Split on comma, "and", or whitespace between valid day names
  const parts = dayListStr
    .toLowerCase()
    .split(/\s*,\s*|\s+and\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const days: DayOfWeek[] = [];
  const seen = new Set<DayOfWeek>();

  for (const part of parts) {
    // Handle potential whitespace-separated days within a part
    const words = part.split(/\s+/).filter((w) => w.length > 0);
    for (const word of words) {
      const day = DAY_NAME_MAP[word];
      if (day === undefined) {
        return null; // Invalid day name
      }
      if (!seen.has(day)) {
        seen.add(day);
        days.push(day);
      }
    }
  }

  // Sort canonically (Sunday first through Saturday)
  days.sort((a, b) => DAY_ORDER[a] - DAY_ORDER[b]);
  return days;
}

/**
 * Create a Span from a regex match in normalized text, mapping back to original text
 */
function createSpanFromMatch(
  match: RegExpExecArray,
  _normalizedText: string,
  originalText: string
): Span {
  // Find the corresponding position in the original text
  // Since normalization is mostly case and whitespace changes, we search for the pattern
  const normalizedMatch = match[0].toLowerCase();
  const lowerOriginal = originalText.toLowerCase();

  // Find position in original text by searching for the pattern
  let start = lowerOriginal.indexOf(normalizedMatch);
  if (start === -1) {
    // Fallback: use normalized positions
    start = match.index;
  }

  const end = start + match[0].length;
  const raw = originalText.slice(start, end);

  return { start, end, raw };
}

// ============================================================================
// Internal Match Result Type
// ============================================================================

interface InternalMatch {
  rule: RecurrenceRule;
  span: Span;
}

// ============================================================================
// Daily Pattern Parsers
// ============================================================================

/**
 * Parse "every other day" → daily with interval 2
 */
function tryParseDailyOther(normalizedText: string, originalText: string): InternalMatch | null {
  const match = DAILY_OTHER.exec(normalizedText);
  if (!match) return null;

  const rule: DailyRecurrence = { type: 'daily', interval: 2 };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every N days" → daily with interval N
 */
function tryParseDailyInterval(normalizedText: string, originalText: string): InternalMatch | null {
  const match = DAILY_INTERVAL.exec(normalizedText);
  if (!match) return null;

  const interval = parseInt(match[1] ?? '', 10);
  if (isNaN(interval) || interval < 1) return null;

  const rule: DailyRecurrence = { type: 'daily', interval };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every day" or "daily" → daily with interval 1
 */
function tryParseDailySimple(normalizedText: string, originalText: string): InternalMatch | null {
  const match = DAILY_SIMPLE.exec(normalizedText);
  if (!match) return null;

  const rule: DailyRecurrence = { type: 'daily', interval: 1 };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

// ============================================================================
// Weekly Pattern Parsers
// ============================================================================

/**
 * Parse "weekly on mon, wed, fri" → weekly with specific days
 */
function tryParseWeeklyOnDays(normalizedText: string, originalText: string): InternalMatch | null {
  const match = WEEKLY_ON_DAYS.exec(normalizedText);
  if (!match?.[1]) return null;

  const days = parseDayList(match[1]);
  if (!days || days.length === 0) return null;

  // Extract interval if present
  let interval = 1;
  const intervalMatch = /every\s+(\d+|other)\s+weeks?/i.exec(normalizedText);
  if (intervalMatch?.[1]) {
    interval = intervalMatch[1] === 'other' ? 2 : parseInt(intervalMatch[1], 10);
    if (isNaN(interval) || interval < 1) interval = 1;
  }

  const rule: WeeklyRecurrence = { type: 'weekly', interval, daysOfWeek: days };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every mon, wed, fri" or "every monday and friday" → weekly with specific days
 */
function tryParseEveryDays(normalizedText: string, originalText: string): InternalMatch | null {
  const match = EVERY_DAY_LIST.exec(normalizedText);
  if (!match?.[1]) return null;

  // Avoid matching "every day" which should be daily
  if (/\bevery\s+day\b/i.test(normalizedText)) return null;

  const days = parseDayList(match[1]);
  if (!days || days.length === 0) return null;

  const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: days };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every monday" (single day) → weekly with that day
 */
function tryParseEverySingleDay(
  normalizedText: string,
  originalText: string
): InternalMatch | null {
  // First check it's not part of a list or "every other day"
  if (EVERY_DAY_LIST.test(normalizedText)) return null;
  if (DAILY_OTHER.test(normalizedText)) return null;
  if (DAILY_SIMPLE.test(normalizedText)) return null;

  const match = EVERY_SINGLE_DAY.exec(normalizedText);
  if (!match?.[1]) return null;

  const day = DAY_NAME_MAP[match[1].toLowerCase()];
  if (!day) return null;

  const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: [day] };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every 2 weeks" or "every other week" → weekly with interval
 */
function tryParseWeeklyInterval(
  normalizedText: string,
  originalText: string
): InternalMatch | null {
  const match = WEEKLY_INTERVAL.exec(normalizedText);
  if (!match?.[1]) return null;

  const interval = match[1] === 'other' ? 2 : parseInt(match[1], 10);
  if (isNaN(interval) || interval < 1) return null;

  const rule: WeeklyRecurrence = { type: 'weekly', interval, daysOfWeek: [] };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "weekly" or "every week" → weekly with interval 1, no specific days
 */
function tryParseWeeklySimple(normalizedText: string, originalText: string): InternalMatch | null {
  const match = WEEKLY_SIMPLE.exec(normalizedText);
  if (!match) return null;

  const rule: WeeklyRecurrence = { type: 'weekly', interval: 1, daysOfWeek: [] };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

// ============================================================================
// Monthly Pattern Parsers
// ============================================================================

/**
 * Parse "monthly on the first monday" → monthly by weekday
 */
function tryParseMonthlyWeekday(
  normalizedText: string,
  originalText: string
): InternalMatch | null {
  const match = MONTHLY_WEEKDAY.exec(normalizedText);
  if (!match?.[1] || !match[2]) return null;

  const ordinal = ORDINAL_MAP[match[1].toLowerCase()];
  const day = DAY_NAME_MAP[match[2].toLowerCase()];

  if (!ordinal || !day) return null;

  const rule: MonthlyByWeekdayRecurrence = {
    type: 'monthly-weekday',
    interval: 1,
    weekOrdinal: ordinal,
    dayOfWeek: day,
  };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "monthly on the last day" → monthly by date with 'last'
 */
function tryParseMonthlyLast(normalizedText: string, originalText: string): InternalMatch | null {
  const match = MONTHLY_LAST.exec(normalizedText);
  if (!match) return null;

  const rule: MonthlyByDateRecurrence = {
    type: 'monthly-date',
    interval: 1,
    dayOfMonth: 'last',
  };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "monthly on the 15th" → monthly by date
 */
function tryParseMonthlyDay(normalizedText: string, originalText: string): InternalMatch | null {
  const match = MONTHLY_DAY.exec(normalizedText);
  if (!match?.[1]) return null;

  const dayOfMonth = parseInt(match[1], 10);
  if (isNaN(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) return null;

  const rule: MonthlyByDateRecurrence = {
    type: 'monthly-date',
    interval: 1,
    dayOfMonth,
  };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "every 3 months" → monthly by date with interval
 */
function tryParseMonthlyInterval(
  normalizedText: string,
  originalText: string
): InternalMatch | null {
  const match = MONTHLY_INTERVAL.exec(normalizedText);
  if (!match?.[1]) return null;

  const interval = parseInt(match[1], 10);
  if (isNaN(interval) || interval < 1) return null;

  const rule: MonthlyByDateRecurrence = {
    type: 'monthly-date',
    interval,
    dayOfMonth: 1,
  };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

/**
 * Parse "monthly" or "every month" → monthly by date on the 1st
 * Does NOT match if "monthly on the" prefix exists (failed specific patterns should not fallback)
 */
function tryParseMonthlySimple(normalizedText: string, originalText: string): InternalMatch | null {
  // Don't match if there's a "monthly on the" prefix - this means a more specific pattern
  // was attempted but failed validation (e.g., "monthly on the 32nd")
  if (MONTHLY_ON_PREFIX.test(normalizedText)) return null;

  const match = MONTHLY_SIMPLE.exec(normalizedText);
  if (!match) return null;

  const rule: MonthlyByDateRecurrence = {
    type: 'monthly-date',
    interval: 1,
    dayOfMonth: 1,
  };
  const span = createSpanFromMatch(match, normalizedText, originalText);

  return { rule, span };
}

// ============================================================================
// Main Parser Functions
// ============================================================================

/**
 * Parse a natural language recurrence expression into a RecurrenceRule
 *
 * @param input - The text to parse for recurrence expressions
 * @returns RecurrenceParseResult if a recurrence was found, null otherwise
 *
 * @example
 * ```typescript
 * // Daily
 * parseRecurrence("every day")
 * // { rule: { type: "daily", interval: 1 }, span: {...} }
 *
 * // Weekly with days
 * parseRecurrence("every monday and friday")
 * // { rule: { type: "weekly", interval: 1, daysOfWeek: ["friday", "monday"] }, span: {...} }
 *
 * // Monthly
 * parseRecurrence("monthly on the 15th")
 * // { rule: { type: "monthly-date", interval: 1, dayOfMonth: 15 }, span: {...} }
 * ```
 */
export function parseRecurrence(input: string): RecurrenceParseResult | null {
  return extractRecurrence(input);
}

/**
 * Extract a recurrence expression from a longer text string
 *
 * This function searches for recurrence patterns within the input text,
 * useful for parsing recurrence from task titles that contain other content.
 *
 * @param text - The text to search for recurrence expressions
 * @returns RecurrenceParseResult if a recurrence was found, null otherwise
 *
 * @example
 * ```typescript
 * extractRecurrence("Weekly report every friday")
 * // { rule: { type: "weekly", interval: 1, daysOfWeek: ["friday"] }, span: {...} }
 *
 * extractRecurrence("Call mom daily")
 * // { rule: { type: "daily", interval: 1 }, span: {...} }
 * ```
 */
export function extractRecurrence(text: string): RecurrenceParseResult | null {
  // Validate input
  if (!text || typeof text !== 'string') return null;

  const normalizedText = normalizeInput(text);
  if (normalizedText.length === 0) return null;

  // Try parsers in order of specificity
  // More specific patterns should be tried before more general ones
  const parsers: ((normalized: string, original: string) => InternalMatch | null)[] = [
    // Daily patterns (specific to general)
    tryParseDailyOther, // "every other day" before generic daily
    tryParseDailyInterval, // "every N days"
    tryParseDailySimple, // "every day", "daily"

    // Weekly patterns (specific to general)
    tryParseWeeklyOnDays, // "weekly on mon, wed" - most specific weekly
    tryParseEveryDays, // "every mon, wed, fri"
    tryParseEverySingleDay, // "every monday"
    tryParseWeeklyInterval, // "every 2 weeks"
    tryParseWeeklySimple, // "weekly", "every week"

    // Monthly patterns (specific to general)
    tryParseMonthlyWeekday, // "monthly on the first monday"
    tryParseMonthlyLast, // "monthly on the last day"
    tryParseMonthlyDay, // "monthly on the 15th"
    tryParseMonthlyInterval, // "every 3 months"
    tryParseMonthlySimple, // "monthly", "every month"
  ];

  for (const parser of parsers) {
    const result = parser(normalizedText, text);
    if (result) {
      return { rule: result.rule, span: result.span };
    }
  }

  return null;
}
