// src/lib/nlp/timeParser.ts
// NLP Time Parser for natural language time expressions

import type { Span } from './types';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Result of parsing a time expression from natural language text
 */
export interface TimeParseResult {
  /** Time in HH:mm format (24-hour) */
  time: string;
  /** Original matched text */
  matched: string;
  /** Character positions of the matched text in the original input [start, end) end-exclusive */
  matchSpan: Span;
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Default hours for named time expressions
 * Exported for potential future configurability
 */
export const NAMED_TIME_DEFAULTS: Record<string, string> = {
  noon: '12:00',
  midnight: '00:00',
  morning: '09:00',
  afternoon: '14:00',
  evening: '18:00',
  night: '21:00',
} as const;

// Maximum input length to prevent regex performance issues
const MAX_INPUT_LENGTH = 500;

// ============================================================================
// Precompiled Regex Patterns
// ============================================================================

// 12-hour: "at 3pm", "at 3:30pm", "at 3 pm", "at 3 p.m."
// Uses word boundary \bat\b to prevent matching inside words like "what" or "chat"
const TIME_12H_PATTERN = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)/gi;

// 24-hour: "at 15:00", "at 9:30"
// Negative lookahead to prevent matching "at 3:30pm" as 24-hour
const TIME_24H_PATTERN = /\bat\s+(\d{1,2}):(\d{2})(?!\s*(?:am|pm|a\.m\.|p\.m\.))/gi;

// Named times: "at noon", "at midnight", "at morning", etc.
const NAMED_TIME_PATTERN = /\bat\s+(noon|midnight|morning|afternoon|evening|night)\b/gi;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Format hour and minute to HH:mm string with zero-padding
 */
function formatTime(hour: number, minute: number): string {
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

/**
 * Normalize time values to HH:mm format with validation
 * Returns null for invalid times
 *
 * @param hour - Hour value (1-12 for 12-hour, 0-23 for 24-hour)
 * @param minute - Minute value (0-59)
 * @param meridiem - Optional 'am' or 'pm' for 12-hour conversion
 * @returns HH:mm string or null if invalid
 */
function normalizeToTime(hour: number, minute: number, meridiem?: 'am' | 'pm'): string | null {
  // Validate minutes
  if (minute < 0 || minute > 59) return null;

  if (meridiem) {
    // 12-hour validation: 1-12 only
    if (hour < 1 || hour > 12) return null;

    // Convert to 24-hour format
    // 12am = 00:xx, 12pm = 12:xx
    if (hour === 12) {
      hour = meridiem === 'am' ? 0 : 12;
    } else if (meridiem === 'pm') {
      hour += 12;
    }
  } else {
    // 24-hour validation: 0-23
    if (hour < 0 || hour > 23) return null;
  }

  return formatTime(hour, minute);
}

/**
 * Normalize meridiem string to standard 'am' or 'pm'
 */
function normalizeMeridiem(meridiem: string): 'am' | 'pm' {
  const lower = meridiem.toLowerCase().replace(/\./g, '');
  return lower === 'am' ? 'am' : 'pm';
}

// ============================================================================
// Internal Match Type
// ============================================================================

interface InternalTimeMatch {
  time: string;
  matched: string;
  start: number;
  end: number;
  patternPriority: number; // Lower = higher priority for tie-breaking
}

// ============================================================================
// Pattern Matching Functions
// ============================================================================

/**
 * Find all 12-hour time matches in the text
 */
function find12HourMatches(text: string): InternalTimeMatch[] {
  const matches: InternalTimeMatch[] = [];

  // Reset regex lastIndex for global matching
  TIME_12H_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TIME_12H_PATTERN.exec(text)) !== null) {
    const hourStr = match[1];
    const minuteStr = match[2] ?? '0';
    const meridiemStr = match[3];

    if (!hourStr || !meridiemStr) continue;

    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    const meridiem = normalizeMeridiem(meridiemStr);

    const time = normalizeToTime(hour, minute, meridiem);
    if (time) {
      matches.push({
        time,
        matched: match[0],
        start: match.index,
        end: match.index + match[0].length,
        patternPriority: 0, // Highest priority (most specific)
      });
    }
  }

  return matches;
}

/**
 * Find all 24-hour time matches in the text
 */
function find24HourMatches(text: string): InternalTimeMatch[] {
  const matches: InternalTimeMatch[] = [];

  // Reset regex lastIndex for global matching
  TIME_24H_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TIME_24H_PATTERN.exec(text)) !== null) {
    const hourStr = match[1];
    const minuteStr = match[2];

    if (!hourStr || !minuteStr) continue;

    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);

    const time = normalizeToTime(hour, minute);
    if (time) {
      matches.push({
        time,
        matched: match[0],
        start: match.index,
        end: match.index + match[0].length,
        patternPriority: 1, // Lower priority than 12-hour
      });
    }
  }

  return matches;
}

/**
 * Find all named time matches in the text
 */
function findNamedTimeMatches(text: string): InternalTimeMatch[] {
  const matches: InternalTimeMatch[] = [];

  // Reset regex lastIndex for global matching
  NAMED_TIME_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = NAMED_TIME_PATTERN.exec(text)) !== null) {
    const name = match[1]?.toLowerCase();

    if (!name) continue;

    const time = NAMED_TIME_DEFAULTS[name];
    if (time) {
      matches.push({
        time,
        matched: match[0],
        start: match.index,
        end: match.index + match[0].length,
        patternPriority: 2, // Lowest priority
      });
    }
  }

  return matches;
}

/**
 * Find all time matches across all patterns
 * Returns matches sorted by start index, with pattern priority as tie-breaker
 */
function findAllMatches(text: string): InternalTimeMatch[] {
  const allMatches: InternalTimeMatch[] = [
    ...find12HourMatches(text),
    ...find24HourMatches(text),
    ...findNamedTimeMatches(text),
  ];

  // Sort by start index first, then by pattern priority for ties
  return allMatches.sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    return a.patternPriority - b.patternPriority;
  });
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Parse a time expression from natural language text
 *
 * Supports the following patterns:
 * - 12-hour format: "at 3pm", "at 3:30pm", "at 3 pm", "at 3 p.m."
 * - 24-hour format: "at 15:00", "at 9:30"
 * - Named times: "at noon", "at midnight", "at morning", "at afternoon", "at evening", "at night"
 *
 * The parser requires the "at" prefix to avoid false positives.
 * Returns the earliest valid time match in the input.
 *
 * @param text - The text to parse for time expressions
 * @returns TimeParseResult if a time was found, null otherwise
 *
 * @example
 * ```typescript
 * parseTime("at 3pm")
 * // { time: "15:00", matched: "at 3pm", matchSpan: { start: 0, end: 6, raw: "at 3pm" } }
 *
 * parseTime("meeting at 15:00 tomorrow")
 * // { time: "15:00", matched: "at 15:00", matchSpan: { start: 8, end: 16, raw: "at 15:00" } }
 *
 * parseTime("at noon")
 * // { time: "12:00", matched: "at noon", matchSpan: { start: 0, end: 7, raw: "at noon" } }
 * ```
 */
export function parseTime(text: string): TimeParseResult | null {
  // Input validation
  if (!text || typeof text !== 'string') return null;

  // Short-circuit: check if text contains "at" (case-insensitive)
  // This optimization prevents regex execution on inputs without potential matches
  if (!/\bat\b/i.test(text)) return null;

  // Truncate to max length to prevent performance issues
  const normalizedText = text.slice(0, MAX_INPUT_LENGTH);

  // Find all matches and return the earliest one
  const matches = findAllMatches(normalizedText);

  if (matches.length === 0) return null;

  const firstMatch = matches[0];
  if (!firstMatch) return null;

  return {
    time: firstMatch.time,
    matched: firstMatch.matched,
    matchSpan: {
      start: firstMatch.start,
      end: firstMatch.end,
      raw: firstMatch.matched,
    },
  };
}

/**
 * Extract time span from text (alias for parseTime for semantic clarity)
 *
 * Use this function when you need to extract time and remove it from text.
 * The matchSpan provides the exact positions to remove.
 *
 * @param text - The text to extract time from
 * @returns TimeParseResult if a time was found, null otherwise
 */
export function extractTimeSpan(text: string): TimeParseResult | null {
  return parseTime(text);
}

/**
 * Remove matched spans from text, preserving original formatting
 *
 * Applies span removals in reverse order (highest index first) to preserve indices.
 * This is useful when composing multiple parsers (date + time).
 *
 * @param text - Original text
 * @param spans - Spans to remove (in any order)
 * @returns Text with spans removed
 *
 * @example
 * ```typescript
 * removeSpans("Meeting at 15:00!", [{ start: 8, end: 16, raw: "at 15:00" }])
 * // "Meeting !"
 * ```
 */
export function removeSpans(text: string, spans: Span[]): string {
  if (spans.length === 0) return text;

  // Sort spans by start index in descending order
  const sortedSpans = [...spans].sort((a, b) => b.start - a.start);

  let result = text;
  for (const span of sortedSpans) {
    result = result.slice(0, span.start) + result.slice(span.end);
  }

  return result;
}
