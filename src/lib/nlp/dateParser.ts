// src/lib/nlp/dateParser.ts
// NLP Date Parser for natural language date expressions

import type { Token, Span } from './types';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Result of parsing a date expression from natural language text
 */
export interface DateParseResult {
  /** Due date in ISO format (YYYY-MM-DD) */
  dueDate: string;
  /** Due time in HH:mm format, or null if no time specified */
  dueTime: string | null;
  /** Character positions of the matched text in the original input */
  span: Span;
  /** Confidence level of the parse */
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Options for date parsing behavior
 */
export interface ParseDateOptions {
  /** Reference date for relative expressions (defaults to current date) */
  referenceDate?: Date;
  /** Whether to prefer future dates for ambiguous expressions (default: true) */
  preferFuture?: boolean;
  /** Order for numeric date parsing (default: 'MDY' for US format) */
  numericDateOrder?: 'MDY' | 'DMY';
}

/**
 * Internal type for date components before constructing a Date
 */
interface DateComponents {
  year: number;
  month: number; // 1-indexed (1 = January)
  day: number;
  hour?: number;
  minute?: number;
}

/**
 * Internal type for time components
 */
interface TimeComponents {
  hour: number;
  minute: number;
}

/**
 * Internal match result with position info
 */
interface InternalMatch {
  date: Date;
  span: { start: number; end: number };
  confidence: 'high' | 'medium' | 'low';
  time?: TimeComponents;
}

// ============================================================================
// Constants and Patterns
// ============================================================================

const DAY_NAMES: Record<string, number> = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

const MONTH_NAMES: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

// Maximum input length to prevent regex performance issues
const MAX_INPUT_LENGTH = 500;

// Precompiled patterns for performance
const RELATIVE_DAY_PATTERN = /\b(today|tomorrow|yesterday)\b/i;
const RELATIVE_OFFSET_PATTERN = /\bin\s+(\d+|a|an)\s+(day|days|week|weeks)\b/i;
const NEXT_DAY_PATTERN =
  /\bnext\s+(sunday|sun|monday|mon|tuesday|tue|tues|wednesday|wed|thursday|thu|thur|thurs|friday|fri|saturday|sat)\b/i;
const THIS_DAY_PATTERN =
  /\bthis\s+(sunday|sun|monday|mon|tuesday|tue|tues|wednesday|wed|thursday|thu|thur|thurs|friday|fri|saturday|sat)\b/i;
const BARE_DAY_PATTERN =
  /\b(sunday|sun|monday|mon|tuesday|tue|tues|wednesday|wed|thursday|thu|thur|thurs|friday|fri|saturday|sat)\b/i;

// Month + day patterns
const MONTH_DAY_PATTERN =
  /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i;
const DAY_MONTH_PATTERN =
  /\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\b/i;

// ISO date pattern (YYYY-MM-DD)
const ISO_DATE_PATTERN = /\b(\d{4})-(\d{2})-(\d{2})\b/;

// Numeric date with slashes (MM/DD/YYYY, DD/MM/YYYY, or MM/DD, DD/MM)
const NUMERIC_DATE_FULL_PATTERN = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/;
const NUMERIC_DATE_SHORT_PATTERN = /\b(\d{1,2})\/(\d{1,2})\b/;

// Time patterns
const TIME_12H_PATTERN = /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
const TIME_24H_PATTERN = /\b(\d{2}):(\d{2})\b/;
const NAMED_TIME_PATTERN = /\b(noon|midnight)\b/i;

// ============================================================================
// Core Utility Functions
// ============================================================================

/**
 * Creates an immutable clone of a Date object
 */
function cloneDate(date: Date): Date {
  return new Date(date.getTime());
}

/**
 * Constructs a Date from components with validation
 * Returns null if the resulting date doesn't match the input components
 */
function buildDate(components: DateComponents): Date | null {
  const { year, month, day, hour = 0, minute = 0 } = components;

  // Validate month range
  if (month < 1 || month > 12) return null;

  // Validate day range (basic check)
  if (day < 1 || day > 31) return null;

  // Construct the date (month is 0-indexed in JS Date)
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);

  // Validate that the constructed date matches inputs
  // This catches invalid dates like Feb 30
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

/**
 * Formats a Date to ISO date string (YYYY-MM-DD) using local time
 */
function formatDueDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats time components to HH:mm string
 */
function formatDueTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Checks if a year is a leap year
 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Gets the number of days in a month (1-indexed)
 */
function getDaysInMonth(year: number, month: number): number {
  const daysPerMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month === 2 && isLeapYear(year)) return 29;
  return daysPerMonth[month - 1] ?? 31;
}

/**
 * Validates if a date is valid without constructing it
 */
function isValidDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;
  return day <= getDaysInMonth(year, month);
}

/**
 * Gets the start of the Monday-based week containing the given date
 */
function getWeekStart(date: Date): Date {
  const result = cloneDate(date);
  result.setHours(0, 0, 0, 0);
  // JavaScript: 0 = Sunday, 1 = Monday, etc.
  // Convert to Monday-based: Monday = 0, Sunday = 6
  const dayOfWeek = result.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  result.setDate(result.getDate() + mondayOffset);
  return result;
}

/**
 * Adds days to a date (returns new Date, doesn't mutate)
 */
function addDays(date: Date, days: number): Date {
  const result = cloneDate(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Gets the start of day for a date (00:00:00.000)
 */
function startOfDay(date: Date): Date {
  const result = cloneDate(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Checks if date1 is before date2 at the day level
 */
function isDayBefore(date1: Date, date2: Date): boolean {
  const d1 = startOfDay(date1);
  const d2 = startOfDay(date2);
  return d1.getTime() < d2.getTime();
}

// ============================================================================
// Relative Date Parsing
// ============================================================================

/**
 * Parses "today", "tomorrow", "yesterday"
 */
function parseRelativeDay(
  text: string,
  referenceDate: Date,
  _options: Required<ParseDateOptions>
): InternalMatch | null {
  const match = RELATIVE_DAY_PATTERN.exec(text);
  if (!match) return null;

  const keyword = match[1]?.toLowerCase();
  if (!keyword) return null;

  let date: Date;
  switch (keyword) {
    case 'today':
      date = startOfDay(cloneDate(referenceDate));
      break;
    case 'tomorrow':
      date = addDays(startOfDay(referenceDate), 1);
      break;
    case 'yesterday':
      date = addDays(startOfDay(referenceDate), -1);
      break;
    default:
      return null;
  }

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence: 'high',
  };
}

/**
 * Parses "in N days/weeks" expressions
 */
function parseRelativeOffset(
  text: string,
  referenceDate: Date,
  _options: Required<ParseDateOptions>
): InternalMatch | null {
  const match = RELATIVE_OFFSET_PATTERN.exec(text);
  if (!match) return null;

  const numStr = match[1]?.toLowerCase();
  const unit = match[2]?.toLowerCase();
  if (!numStr || !unit) return null;

  // Convert "a"/"an" to 1
  const num = numStr === 'a' || numStr === 'an' ? 1 : parseInt(numStr, 10);
  if (isNaN(num) || num < 0) return null;

  let days: number;
  if (unit === 'day' || unit === 'days') {
    days = num;
  } else if (unit === 'week' || unit === 'weeks') {
    days = num * 7;
  } else {
    return null;
  }

  const date = addDays(startOfDay(referenceDate), days);

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence: 'high',
  };
}

// ============================================================================
// Day Name Parsing
// ============================================================================

/**
 * Gets the next occurrence of a weekday from a reference date
 * If preferFuture is true and the day is today, returns today
 * If preferFuture is true and the day is in the past this week, returns next week
 */
function getNextWeekday(targetDay: number, referenceDate: Date, preferFuture: boolean): Date {
  const refDay = referenceDate.getDay();
  let daysToAdd = targetDay - refDay;

  if (preferFuture) {
    // If the target day is today or in the future this week, use this week
    // If it's in the past this week, use next week
    if (daysToAdd < 0) {
      daysToAdd += 7;
    }
  } else {
    // Without preferFuture, if it's before today, we'd return a past date
    // But typically we still want the nearest occurrence
    if (daysToAdd <= 0) {
      daysToAdd += 7;
    }
  }

  return addDays(startOfDay(referenceDate), daysToAdd);
}

/**
 * Gets the weekday within the current Monday-Sunday week
 */
function getThisWeekday(targetDay: number, referenceDate: Date): Date {
  const weekStart = getWeekStart(referenceDate);
  // targetDay is JS day (0=Sunday, 6=Saturday)
  // Week starts on Monday, so Monday=0 offset, Sunday=6 offset
  const mondayBasedTarget = targetDay === 0 ? 6 : targetDay - 1;
  return addDays(weekStart, mondayBasedTarget);
}

/**
 * Gets the weekday in the following Monday-Sunday week
 */
function getNextWeekWeekday(targetDay: number, referenceDate: Date): Date {
  const weekStart = getWeekStart(referenceDate);
  const nextWeekStart = addDays(weekStart, 7);
  const mondayBasedTarget = targetDay === 0 ? 6 : targetDay - 1;
  return addDays(nextWeekStart, mondayBasedTarget);
}

/**
 * Parses bare weekday names like "monday", "friday"
 */
function parseDayName(
  text: string,
  referenceDate: Date,
  options: Required<ParseDateOptions>
): InternalMatch | null {
  // Avoid matching if "next" or "this" precedes
  const nextMatch = NEXT_DAY_PATTERN.exec(text);
  const thisMatch = THIS_DAY_PATTERN.exec(text);
  const bareMatch = BARE_DAY_PATTERN.exec(text);

  if (!bareMatch) return null;

  // Check if this bare match is part of "next X" or "this X"
  if (
    nextMatch &&
    bareMatch.index >= nextMatch.index &&
    bareMatch.index < nextMatch.index + nextMatch[0].length
  ) {
    return null;
  }
  if (
    thisMatch &&
    bareMatch.index >= thisMatch.index &&
    bareMatch.index < thisMatch.index + thisMatch[0].length
  ) {
    return null;
  }

  const dayName = bareMatch[1]?.toLowerCase();
  if (!dayName) return null;

  const targetDay = DAY_NAMES[dayName];
  if (targetDay === undefined) return null;

  const date = getNextWeekday(targetDay, referenceDate, options.preferFuture);

  return {
    date,
    span: { start: bareMatch.index, end: bareMatch.index + bareMatch[0].length },
    confidence: 'high',
  };
}

/**
 * Parses "this monday", "this friday", etc.
 */
function parseThisDay(
  text: string,
  referenceDate: Date,
  options: Required<ParseDateOptions>
): InternalMatch | null {
  const match = THIS_DAY_PATTERN.exec(text);
  if (!match) return null;

  const dayName = match[1]?.toLowerCase();
  if (!dayName) return null;

  const targetDay = DAY_NAMES[dayName];
  if (targetDay === undefined) return null;

  const date = getThisWeekday(targetDay, referenceDate);

  // Determine confidence based on whether the date is in the past
  const isPast = isDayBefore(date, referenceDate);
  const confidence = isPast && options.preferFuture ? 'low' : 'high';

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence,
  };
}

/**
 * Parses "next monday", "next friday", etc.
 */
function parseNextDay(
  text: string,
  referenceDate: Date,
  _options: Required<ParseDateOptions>
): InternalMatch | null {
  const match = NEXT_DAY_PATTERN.exec(text);
  if (!match) return null;

  const dayName = match[1]?.toLowerCase();
  if (!dayName) return null;

  const targetDay = DAY_NAMES[dayName];
  if (targetDay === undefined) return null;

  const date = getNextWeekWeekday(targetDay, referenceDate);

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence: 'high',
  };
}

// ============================================================================
// Specific Date Parsing
// ============================================================================

/**
 * Parses "jan 15", "january 15th", etc.
 */
function parseMonthDay(
  text: string,
  referenceDate: Date,
  options: Required<ParseDateOptions>
): InternalMatch | null {
  // Try "month day" format first
  let match = MONTH_DAY_PATTERN.exec(text);
  let monthName: string | undefined;
  let dayStr: string | undefined;

  if (match) {
    monthName = match[1]?.toLowerCase();
    dayStr = match[2];
  } else {
    // Try "day month" format
    match = DAY_MONTH_PATTERN.exec(text);
    if (match) {
      dayStr = match[1];
      monthName = match[2]?.toLowerCase();
    }
  }

  if (!match || !monthName || !dayStr) return null;

  const month = MONTH_NAMES[monthName];
  const day = parseInt(dayStr, 10);
  if (month === undefined || isNaN(day)) return null;

  // Determine year - use current year, but if preferFuture and date is past, use next year
  let year = referenceDate.getFullYear();

  // Validate the date first with current year
  if (!isValidDate(year, month, day)) return null;

  const tentativeDate = buildDate({ year, month, day });
  if (!tentativeDate) return null;

  // If preferFuture and date is in the past, use next year
  if (options.preferFuture && isDayBefore(tentativeDate, referenceDate)) {
    year++;
    // Revalidate for next year (handles leap year edge cases)
    if (!isValidDate(year, month, day)) return null;
  }

  const date = buildDate({ year, month, day });
  if (!date) return null;

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence: 'high',
  };
}

/**
 * Parses ISO dates like "2024-01-15"
 */
function parseISODate(text: string): InternalMatch | null {
  const match = ISO_DATE_PATTERN.exec(text);
  if (!match) return null;

  const year = parseInt(match[1] ?? '', 10);
  const month = parseInt(match[2] ?? '', 10);
  const day = parseInt(match[3] ?? '', 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  if (!isValidDate(year, month, day)) return null;

  const date = buildDate({ year, month, day });
  if (!date) return null;

  return {
    date,
    span: { start: match.index, end: match.index + match[0].length },
    confidence: 'high',
  };
}

/**
 * Parses numeric dates like "01/15/2024" or "01/15"
 */
function parseNumericDate(
  text: string,
  referenceDate: Date,
  options: Required<ParseDateOptions>
): InternalMatch | null {
  // Try full format first (with year)
  let match = NUMERIC_DATE_FULL_PATTERN.exec(text);
  if (match) {
    const first = parseInt(match[1] ?? '', 10);
    const second = parseInt(match[2] ?? '', 10);
    const year = parseInt(match[3] ?? '', 10);

    if (isNaN(first) || isNaN(second) || isNaN(year)) return null;

    let month: number, day: number;
    if (options.numericDateOrder === 'DMY') {
      day = first;
      month = second;
    } else {
      month = first;
      day = second;
    }

    if (!isValidDate(year, month, day)) return null;

    const date = buildDate({ year, month, day });
    if (!date) return null;

    // Determine if ambiguous (both could be valid as month or day)
    const isAmbiguous = first <= 12 && second <= 12 && first !== second;

    return {
      date,
      span: { start: match.index, end: match.index + match[0].length },
      confidence: isAmbiguous ? 'medium' : 'high',
    };
  }

  // Try short format (without year)
  match = NUMERIC_DATE_SHORT_PATTERN.exec(text);
  if (match) {
    const first = parseInt(match[1] ?? '', 10);
    const second = parseInt(match[2] ?? '', 10);

    if (isNaN(first) || isNaN(second)) return null;

    let month: number, day: number;
    if (options.numericDateOrder === 'DMY') {
      day = first;
      month = second;
    } else {
      month = first;
      day = second;
    }

    let year = referenceDate.getFullYear();
    if (!isValidDate(year, month, day)) return null;

    let date = buildDate({ year, month, day });
    if (!date) return null;

    // If preferFuture and date is past, use next year
    if (options.preferFuture && isDayBefore(date, referenceDate)) {
      year++;
      if (!isValidDate(year, month, day)) return null;
      date = buildDate({ year, month, day });
      if (!date) return null;
    }

    // Determine if ambiguous
    const isAmbiguous = first <= 12 && second <= 12 && first !== second;

    return {
      date,
      span: { start: match.index, end: match.index + match[0].length },
      confidence: isAmbiguous ? 'medium' : 'high',
    };
  }

  return null;
}

// ============================================================================
// Time Parsing
// ============================================================================

/**
 * Parse time expressions from text
 */
function parseTime(
  text: string
): { time: TimeComponents; span: { start: number; end: number } } | null {
  // Try named times first
  const namedMatch = NAMED_TIME_PATTERN.exec(text);
  if (namedMatch) {
    const name = namedMatch[1]?.toLowerCase();
    if (name === 'noon') {
      return {
        time: { hour: 12, minute: 0 },
        span: { start: namedMatch.index, end: namedMatch.index + namedMatch[0].length },
      };
    }
    if (name === 'midnight') {
      return {
        time: { hour: 0, minute: 0 },
        span: { start: namedMatch.index, end: namedMatch.index + namedMatch[0].length },
      };
    }
  }

  // Try 12-hour format
  const match12 = TIME_12H_PATTERN.exec(text);
  if (match12) {
    let hour = parseInt(match12[1] ?? '', 10);
    const minute = parseInt(match12[2] ?? '0', 10);
    const period = match12[3]?.toLowerCase();

    if (isNaN(hour) || isNaN(minute) || hour < 1 || hour > 12 || minute < 0 || minute > 59) {
      return null;
    }

    // Convert to 24-hour
    if (period === 'am') {
      if (hour === 12) hour = 0;
    } else if (period === 'pm') {
      if (hour !== 12) hour += 12;
    }

    return {
      time: { hour, minute },
      span: { start: match12.index, end: match12.index + match12[0].length },
    };
  }

  // Try 24-hour format
  const match24 = TIME_24H_PATTERN.exec(text);
  if (match24) {
    const hour = parseInt(match24[1] ?? '', 10);
    const minute = parseInt(match24[2] ?? '', 10);

    if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }

    return {
      time: { hour, minute },
      span: { start: match24.index, end: match24.index + match24[0].length },
    };
  }

  return null;
}

// ============================================================================
// Main Parser Function
// ============================================================================

/**
 * Parse a natural language date expression into structured date/time data
 *
 * @param text - The text to parse for date expressions
 * @param options - Parsing options
 * @returns DateParseResult if a date was found, null otherwise
 *
 * @example
 * ```typescript
 * // Relative dates
 * parseDateExpression("tomorrow")
 * // { dueDate: "2025-01-16", dueTime: null, confidence: "high", span: {...} }
 *
 * // Weekdays
 * parseDateExpression("next friday")
 * // { dueDate: "2025-01-24", dueTime: null, confidence: "high", span: {...} }
 *
 * // Specific dates
 * parseDateExpression("jan 15")
 * // { dueDate: "2025-01-15", dueTime: null, confidence: "high", span: {...} }
 *
 * // With time
 * parseDateExpression("tomorrow at 3pm")
 * // { dueDate: "2025-01-16", dueTime: "15:00", confidence: "high", span: {...} }
 * ```
 */
export function parseDateExpression(
  text: string,
  options?: ParseDateOptions
): DateParseResult | null {
  // Normalize input
  if (!text || typeof text !== 'string') return null;

  const normalizedText = text.slice(0, MAX_INPUT_LENGTH).toLowerCase().trim();
  if (normalizedText.length === 0) return null;

  // Set up options with defaults
  const opts: Required<ParseDateOptions> = {
    referenceDate: options?.referenceDate ?? new Date(),
    preferFuture: options?.preferFuture ?? true,
    numericDateOrder: options?.numericDateOrder ?? 'MDY',
  };

  // Create single reference date for all parsing (never mutate)
  const referenceDate = startOfDay(cloneDate(opts.referenceDate));

  // Try parsing patterns in order of specificity (most specific first)
  const parsers: (() => InternalMatch | null)[] = [
    // 1. ISO dates (most specific)
    () => parseISODate(normalizedText),
    // 2. Full numeric dates with year
    () => {
      const result = parseNumericDate(normalizedText, referenceDate, opts);
      // Only return if it has a year (4-digit)
      if (
        result &&
        /\d{1,2}\/\d{1,2}\/\d{4}/.test(normalizedText.slice(result.span.start, result.span.end))
      ) {
        return result;
      }
      return null;
    },
    // 3. "next weekday" expressions
    () => parseNextDay(normalizedText, referenceDate, opts),
    // 4. "this weekday" expressions
    () => parseThisDay(normalizedText, referenceDate, opts),
    // 5. Month + day specific dates
    () => parseMonthDay(normalizedText, referenceDate, opts),
    // 6. Bare weekday names
    () => parseDayName(normalizedText, referenceDate, opts),
    // 7. Relative with offset (in N days)
    () => parseRelativeOffset(normalizedText, referenceDate, opts),
    // 8. Relative day (today, tomorrow, yesterday)
    () => parseRelativeDay(normalizedText, referenceDate, opts),
    // 9. Short numeric dates (without year) - lower priority
    () => parseNumericDate(normalizedText, referenceDate, opts),
  ];

  let dateMatch: InternalMatch | null = null;
  for (const parser of parsers) {
    dateMatch = parser();
    if (dateMatch) break;
  }

  if (!dateMatch) return null;

  // Try to parse time from the remaining text
  const timeResult = parseTime(normalizedText);

  // Build the result
  const dueDate = formatDueDate(dateMatch.date);
  const dueTime = timeResult ? formatDueTime(timeResult.time.hour, timeResult.time.minute) : null;

  // Calculate combined span if both date and time found
  let span: Span;
  if (timeResult) {
    // Combine spans, taking the min start and max end
    const combinedStart = Math.min(dateMatch.span.start, timeResult.span.start);
    const combinedEnd = Math.max(dateMatch.span.end, timeResult.span.end);
    span = {
      start: combinedStart,
      end: combinedEnd,
      raw: text.slice(combinedStart, combinedEnd),
    };
  } else {
    span = {
      start: dateMatch.span.start,
      end: dateMatch.span.end,
      raw: text.slice(dateMatch.span.start, dateMatch.span.end),
    };
  }

  return {
    dueDate,
    dueTime,
    span,
    confidence: dateMatch.confidence,
  };
}

// ============================================================================
// Tokenizer Integration
// ============================================================================

/**
 * Extract date from a token stream (integration with NLP tokenizer)
 *
 * This function works with the tokenizer output from the NLP module.
 * It reconstructs the text from tokens and finds date expressions.
 *
 * @param tokens - Token stream from tokenize()
 * @param options - Parsing options
 * @returns DateParseResult if a date was found, null otherwise
 */
export function extractDateFromTokens(
  tokens: Token[],
  options?: ParseDateOptions
): DateParseResult | null {
  if (tokens.length === 0) return null;

  // Reconstruct text from tokens for parsing
  // We focus on 'text' tokens since dates appear in plain text
  const textTokens = tokens.filter((t) => t.type === 'text');
  if (textTokens.length === 0) return null;

  // Try parsing each text token
  for (const token of textTokens) {
    const result = parseDateExpression(token.value, options);
    if (result) {
      // Adjust span to be relative to original input using token span
      const adjustedSpan: Span = {
        start: token.span.start + result.span.start,
        end: token.span.start + result.span.end,
        raw: result.span.raw,
      };
      return {
        ...result,
        span: adjustedSpan,
      };
    }
  }

  return null;
}
