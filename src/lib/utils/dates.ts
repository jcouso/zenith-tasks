// src/lib/utils/dates.ts

/**
 * Date formatting and comparison utilities for TaskFlow Pro.
 * All functions use local timezone and accept optional "now" for testing.
 */

/** Default number of days for isUpcoming check */
export const DEFAULT_UPCOMING_DAYS = 7;

/** Default number of days to look back for completed tasks */
export const COMPLETED_LOOKBACK_DAYS = 30;

// ============================================================================
// Core Helper Functions
// ============================================================================

/**
 * Normalizes a Date or ISO date string to a Date object.
 * Centralizes Date|string conversion to avoid duplication across functions.
 *
 * @param date - Date object or ISO date string (YYYY-MM-DD)
 * @returns Date object if valid, null otherwise
 */
export function normalizeToDate(date: Date | string): Date | null {
  if (date instanceof Date) {
    return isNaN(date.getTime()) ? null : date;
  }
  return parseISODate(date);
}

/**
 * Returns a new Date set to the start of the given day (00:00:00.000).
 * Uses setHours/setMinutes/etc. rather than millisecond arithmetic
 * to avoid DST boundary issues.
 *
 * @param date - Date to get start of day for
 * @returns New Date at 00:00:00.000
 */
export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Returns a new Date set to the end of the given day (23:59:59.999).
 * Uses setHours/setMinutes/etc. rather than millisecond arithmetic
 * to avoid DST boundary issues.
 *
 * @param date - Date to get end of day for
 * @returns New Date at 23:59:59.999
 */
export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Validates if a string is a valid ISO date format (YYYY-MM-DD).
 * Also verifies the date is real (e.g., Feb 30 returns false).
 *
 * @param dateString - String to validate
 * @returns true if valid ISO date, false otherwise
 */
export function isValidISODate(dateString: string): boolean {
  // Check format first
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match?.[1] || !match[2] || !match[3]) return false;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  // Validate month range
  if (month < 1 || month > 12) return false;

  // Create date and verify components match input
  // This catches invalid dates like Feb 30
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/**
 * Validates if a string is a valid time format (HH:mm).
 * Hours must be 00-23, minutes must be 00-59.
 *
 * @param timeString - String to validate
 * @returns true if valid HH:mm format, false otherwise
 */
export function isValidTime(timeString: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(timeString);
  if (!match?.[1] || !match[2]) return false;

  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);

  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

// ============================================================================
// Parsing Functions
// ============================================================================

/**
 * Parses an ISO date string (YYYY-MM-DD) to a Date object.
 * Returns the date at start of day in local timezone.
 *
 * @param dateString - ISO date string to parse
 * @returns Date object at start of day, or null if invalid
 *
 * @example
 * ```typescript
 * parseISODate("2025-01-15")  // Date at 00:00:00 local time
 * parseISODate("invalid")     // null
 * parseISODate("2025-02-30")  // null (invalid date)
 * ```
 */
export function parseISODate(dateString: string): Date | null {
  if (!isValidISODate(dateString)) return null;

  const parts = dateString.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  // Create date in local timezone at start of day
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Parses a time string (HH:mm) to hours and minutes components.
 *
 * @param timeString - Time string to parse
 * @returns Object with hours and minutes, or null if invalid
 *
 * @example
 * ```typescript
 * parseTime("14:30")  // { hours: 14, minutes: 30 }
 * parseTime("25:00")  // null (invalid hours)
 * ```
 */
export function parseTime(timeString: string): { hours: number; minutes: number } | null {
  if (!isValidTime(timeString)) return null;

  const parts = timeString.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  return { hours, minutes };
}

/**
 * Parses a time string (HH:mm) to minutes since midnight.
 * Useful for sorting tasks by time.
 *
 * @param timeString - Time string to parse (HH:mm format) or null/undefined
 * @returns Minutes since midnight, or null if invalid
 *
 * @example
 * ```typescript
 * parseTimeToMinutes("14:30")  // 870 (14*60 + 30)
 * parseTimeToMinutes("00:00")  // 0
 * parseTimeToMinutes("23:59")  // 1439
 * parseTimeToMinutes(null)     // null
 * parseTimeToMinutes("invalid") // null
 * ```
 */
export function parseTimeToMinutes(timeString: string | null | undefined): number | null {
  if (!timeString) return null;
  const parsed = parseTime(timeString);
  if (!parsed) return null;
  return parsed.hours * 60 + parsed.minutes;
}

/**
 * Combines an ISO date string and HH:mm time string into a Date object.
 *
 * @param date - ISO date string (YYYY-MM-DD)
 * @param time - Time string (HH:mm)
 * @returns Combined Date object, or null if either input is invalid
 *
 * @example
 * ```typescript
 * combineDateAndTime("2025-01-15", "14:30")  // Date at Jan 15, 2025 2:30 PM
 * combineDateAndTime("invalid", "14:30")     // null
 * ```
 */
export function combineDateAndTime(date: string, time: string): Date | null {
  const parsedDate = parseISODate(date);
  const parsedTime = parseTime(time);

  if (!parsedDate || !parsedTime) return null;

  parsedDate.setHours(parsedTime.hours, parsedTime.minutes, 0, 0);
  return parsedDate;
}

// ============================================================================
// Formatting Functions
// ============================================================================

/**
 * Formats a Date to ISO date string (YYYY-MM-DD).
 *
 * @param date - Date to format
 * @returns ISO date string with zero-padded month and day
 *
 * @example
 * ```typescript
 * formatISODate(new Date(2025, 0, 5))  // "2025-01-05"
 * ```
 */
export function formatISODate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Gets today's date as a local YYYY-MM-DD string.
 * Convenience wrapper around formatISODate(new Date()).
 *
 * @param now - Reference date (defaults to current date, useful for testing)
 * @returns Today's date in YYYY-MM-DD format
 *
 * @example
 * ```typescript
 * getTodayString()  // "2025-01-15" (current date)
 * getTodayString(new Date(2024, 5, 15))  // "2024-06-15"
 * ```
 */
export function getTodayString(now: Date = new Date()): string {
  return formatISODate(now);
}

/**
 * Formats a Date to 24-hour time string (HH:mm).
 *
 * @param date - Date to format
 * @returns Time string in HH:mm format
 *
 * @example
 * ```typescript
 * formatTime(new Date(2025, 0, 15, 14, 5))  // "14:05"
 * formatTime(new Date(2025, 0, 15, 0, 0))   // "00:00"
 * ```
 */
export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Converts a 24-hour time string to 12-hour format with AM/PM.
 *
 * @param time - Time string in HH:mm format
 * @returns Time string in 12-hour format (e.g., "2:30 PM")
 *
 * @example
 * ```typescript
 * formatDisplayTime("14:30")  // "2:30 PM"
 * formatDisplayTime("00:00")  // "12:00 AM"
 * formatDisplayTime("12:00")  // "12:00 PM"
 * ```
 */
export function formatDisplayTime(time: string): string {
  const parsed = parseTime(time);
  if (!parsed) return time;

  const { hours, minutes } = parsed;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = String(hours === 0 ? 12 : hours > 12 ? hours - 12 : hours);
  const displayMinutes = String(minutes).padStart(2, '0');

  return `${displayHours}:${displayMinutes} ${period}`;
}

/**
 * Gets the relative day label for a date compared to now.
 * Returns 'today', 'tomorrow', 'yesterday', or null for other dates.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns Relative label or null
 */
export function getRelativeDayLabel(
  date: Date | string,
  now: Date = new Date()
): 'today' | 'tomorrow' | 'yesterday' | null {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return null;

  const targetStart = startOfDay(normalizedDate);
  const todayStart = startOfDay(now);

  const diffTime = targetStart.getTime() - todayStart.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'today';
  if (diffDays === 1) return 'tomorrow';
  if (diffDays === -1) return 'yesterday';
  return null;
}

/**
 * Formats a date for human-readable display.
 * Returns "Today", "Tomorrow", "Yesterday", or formatted date.
 *
 * @param date - Date to format (Date object or ISO string)
 * @param now - Reference date for relative labels (defaults to current date)
 * @returns Human-readable date string
 *
 * @example
 * ```typescript
 * formatDisplayDate(new Date())        // "Today"
 * formatDisplayDate("2025-01-15", now) // "Wed, Jan 15" (if same year as now)
 * formatDisplayDate("2024-01-15", now) // "Jan 15, 2024" (if different year)
 * ```
 */
export function formatDisplayDate(date: Date | string, now: Date = new Date()): string {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return String(date);

  // Check for relative labels
  const relativeLabel = getRelativeDayLabel(normalizedDate, now);
  if (relativeLabel === 'today') return 'Today';
  if (relativeLabel === 'tomorrow') return 'Tomorrow';
  if (relativeLabel === 'yesterday') return 'Yesterday';

  // Format based on whether it's the same year
  const sameYear = normalizedDate.getFullYear() === now.getFullYear();

  if (sameYear) {
    // "Mon, Jan 15"
    const weekday = normalizedDate.toLocaleDateString('en-US', { weekday: 'short' });
    const month = normalizedDate.toLocaleDateString('en-US', { month: 'short' });
    const day = String(normalizedDate.getDate());
    return `${weekday}, ${month} ${day}`;
  } else {
    // "Jan 15, 2024"
    const month = normalizedDate.toLocaleDateString('en-US', { month: 'short' });
    const day = String(normalizedDate.getDate());
    const year = String(normalizedDate.getFullYear());
    return `${month} ${day}, ${year}`;
  }
}

/**
 * Formats a date as a relative time string.
 * Returns "today", "in X days", or "X days ago".
 *
 * @param date - Date to format (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns Relative time string
 *
 * @example
 * ```typescript
 * formatRelativeDate(new Date())                    // "today"
 * formatRelativeDate(addDays(new Date(), 3), now)   // "in 3 days"
 * formatRelativeDate(addDays(new Date(), -2), now)  // "2 days ago"
 * ```
 */
export function formatRelativeDate(date: Date | string, now: Date = new Date()): string {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return String(date);

  // Check for relative day labels first
  const relativeLabel = getRelativeDayLabel(normalizedDate, now);
  if (relativeLabel === 'today') return 'today';
  if (relativeLabel === 'tomorrow') return 'tomorrow';
  if (relativeLabel === 'yesterday') return 'yesterday';

  // Calculate day difference
  const daysDiff = getDaysDifference(now, normalizedDate);

  if (daysDiff > 0) {
    return daysDiff === 1 ? 'in 1 day' : `in ${String(daysDiff)} days`;
  } else {
    const absDiff = Math.abs(daysDiff);
    return absDiff === 1 ? '1 day ago' : `${String(absDiff)} days ago`;
  }
}

// ============================================================================
// Comparison Functions
// ============================================================================

/**
 * Checks if a date is today (same calendar day as now).
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if date is today
 */
export function isToday(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  return isSameDay(normalizedDate, now);
}

/**
 * Checks if a date is tomorrow (next calendar day).
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if date is tomorrow
 */
export function isTomorrow(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  const tomorrow = addDays(startOfDay(now), 1);
  return isSameDay(normalizedDate, tomorrow);
}

/**
 * Checks if a date is yesterday (previous calendar day).
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if date is yesterday
 */
export function isYesterday(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  const yesterday = addDays(startOfDay(now), -1);
  return isSameDay(normalizedDate, yesterday);
}

/**
 * Checks if a date is overdue (before today, not including today).
 * Compares calendar days, not datetime.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if date is before today
 */
export function isOverdue(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  const targetStart = startOfDay(normalizedDate);
  const todayStart = startOfDay(now);

  return targetStart.getTime() < todayStart.getTime();
}

/**
 * Gets the number of days a date is overdue.
 * Returns 0 if the date is today or in the future, or if the date is invalid.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns Number of days overdue (0 if not overdue or invalid)
 *
 * @example
 * ```typescript
 * // If today is Jan 15, 2025
 * getDaysOverdue("2025-01-14", now)  // 1
 * getDaysOverdue("2025-01-13", now)  // 2
 * getDaysOverdue("2025-01-15", now)  // 0 (today)
 * getDaysOverdue("2025-01-16", now)  // 0 (future)
 * getDaysOverdue(null, now)          // 0 (invalid)
 * ```
 */
export function getDaysOverdue(
  date: Date | string | null | undefined,
  now: Date = new Date()
): number {
  if (!date) return 0;

  const normalizedDate = normalizeToDate(date instanceof Date ? date : date);
  if (!normalizedDate) return 0;

  const targetStart = startOfDay(normalizedDate);
  const todayStart = startOfDay(now);

  const diffTime = todayStart.getTime() - targetStart.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return Math.max(0, diffDays);
}

/**
 * Checks if a task's due date (with optional time) is overdue.
 * This is the enhanced version that considers dueTime when checking today's tasks.
 *
 * Overdue semantics:
 * - Past dates are always overdue
 * - Today is NOT overdue by default (date-only)
 * - Today WITH a dueTime is overdue if that time has passed
 * - Future dates are never overdue
 *
 * @param dueDate - ISO date string (YYYY-MM-DD) or null/undefined
 * @param dueTime - Time string (HH:mm) or null/undefined
 * @param now - Reference datetime (defaults to current date/time)
 * @returns true if the task is overdue
 *
 * @example
 * ```typescript
 * // Past date is always overdue
 * isTaskOverdue("2025-01-14", null, new Date(2025, 0, 15))  // true
 *
 * // Today without time is NOT overdue
 * isTaskOverdue("2025-01-15", null, new Date(2025, 0, 15, 14, 0))  // false
 *
 * // Today with past time IS overdue
 * isTaskOverdue("2025-01-15", "10:00", new Date(2025, 0, 15, 14, 0))  // true
 *
 * // Today with future time is NOT overdue
 * isTaskOverdue("2025-01-15", "16:00", new Date(2025, 0, 15, 14, 0))  // false
 * ```
 */
export function isTaskOverdue(
  dueDate: string | null | undefined,
  dueTime?: string | null,
  now: Date = new Date()
): boolean {
  if (!dueDate) return false;

  const parsedDate = parseISODate(dueDate);
  if (!parsedDate) return false;

  const todayStart = startOfDay(now);
  const dueDateStart = startOfDay(parsedDate);

  // Past dates are always overdue
  if (dueDateStart.getTime() < todayStart.getTime()) {
    return true;
  }

  // Future dates are never overdue
  if (dueDateStart.getTime() > todayStart.getTime()) {
    return false;
  }

  // Today: check if dueTime has passed
  if (dueDateStart.getTime() === todayStart.getTime() && dueTime) {
    const parsedTime = parseTime(dueTime);
    if (parsedTime) {
      const dueDateTime = new Date(parsedDate);
      dueDateTime.setHours(parsedTime.hours, parsedTime.minutes, 0, 0);
      return dueDateTime.getTime() < now.getTime();
    }
  }

  // Today without time is not overdue
  return false;
}

/**
 * Checks if a date is upcoming (between tomorrow and N days from now).
 * Exclusive of today, inclusive of the Nth day.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param days - Number of days to look ahead (default: DEFAULT_UPCOMING_DAYS)
 * @param now - Reference date (defaults to current date)
 * @returns true if date is in the upcoming range
 */
export function isUpcoming(
  date: Date | string,
  days: number = DEFAULT_UPCOMING_DAYS,
  now: Date = new Date()
): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  const targetStart = startOfDay(normalizedDate);
  const todayStart = startOfDay(now);
  const tomorrowStart = addDays(todayStart, 1);
  const endDate = addDays(todayStart, days);

  // Between tomorrow (inclusive) and N days from now (inclusive)
  return (
    targetStart.getTime() >= tomorrowStart.getTime() && targetStart.getTime() <= endDate.getTime()
  );
}

/**
 * Checks if two dates are the same calendar day.
 *
 * @param date1 - First date (Date object or ISO string)
 * @param date2 - Second date (Date object or ISO string)
 * @returns true if same calendar day
 */
export function isSameDay(date1: Date | string, date2: Date | string): boolean {
  const normalized1 = normalizeToDate(date1);
  const normalized2 = normalizeToDate(date2);

  if (!normalized1 || !normalized2) return false;

  const start1 = startOfDay(normalized1);
  const start2 = startOfDay(normalized2);

  return start1.getTime() === start2.getTime();
}

/**
 * Checks if a datetime is in the past (before now).
 * Includes time component, not just date.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if datetime is before now
 */
export function isPast(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  return normalizedDate.getTime() < now.getTime();
}

/**
 * Checks if a datetime is in the future (after now).
 * Includes time component, not just date.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param now - Reference date (defaults to current date)
 * @returns true if datetime is after now
 */
export function isFuture(date: Date | string, now: Date = new Date()): boolean {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return false;

  return normalizedDate.getTime() > now.getTime();
}

// ============================================================================
// Calculation Functions
// ============================================================================

/**
 * Adds (or subtracts) days from a date.
 * Uses setDate() method rather than millisecond math to handle
 * DST transitions correctly.
 *
 * @param date - Starting date
 * @param days - Number of days to add (negative to subtract)
 * @returns New Date with days added
 */
export function addDays(date: Date, days: number): Date {
  // Use setDate() for DST safety - millisecond arithmetic can cause
  // issues at DST boundaries where a day isn't exactly 24 hours
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Gets the difference in calendar days between two dates.
 * Uses startOfDay on both dates, so time component is ignored.
 * Returns positive when date2 > date1, negative when date1 > date2.
 *
 * @param date1 - First date (Date object or ISO string)
 * @param date2 - Second date (Date object or ISO string)
 * @returns Difference in days (positive if date2 is later)
 */
export function getDaysDifference(date1: Date | string, date2: Date | string): number {
  const normalized1 = normalizeToDate(date1);
  const normalized2 = normalizeToDate(date2);

  if (!normalized1 || !normalized2) return 0;

  const start1 = startOfDay(normalized1);
  const start2 = startOfDay(normalized2);

  const diffTime = start2.getTime() - start1.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Gets the day of week for a date.
 *
 * @param date - Date to check (Date object or ISO string)
 * @returns Day of week (0 = Sunday, 6 = Saturday), or -1 if invalid
 */
export function getWeekday(date: Date | string): number {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return -1;

  return normalizedDate.getDay();
}

/**
 * Gets the weekday name for a date.
 *
 * @param date - Date to check (Date object or ISO string)
 * @param format - 'short' (Mon) or 'long' (Monday), defaults to 'short'
 * @returns Weekday name, or empty string if invalid
 */
export function getWeekdayName(date: Date | string, format: 'short' | 'long' = 'short'): string {
  const normalizedDate = normalizeToDate(date);
  if (!normalizedDate) return '';

  return normalizedDate.toLocaleDateString('en-US', { weekday: format });
}

/**
 * Returns the number of days in a given month.
 *
 * @param year - Full year (e.g., 2025)
 * @param month - Month number (1-indexed: 1 = January, 12 = December)
 * @returns Number of days in the month
 *
 * @example
 * ```typescript
 * getDaysInMonth(2025, 1)   // 31 (January)
 * getDaysInMonth(2025, 2)   // 28 (February, non-leap year)
 * getDaysInMonth(2024, 2)   // 29 (February, leap year)
 * getDaysInMonth(2025, 4)   // 30 (April)
 * ```
 */
export function getDaysInMonth(year: number, month: number): number {
  // Using month as 1-indexed, so new Date(year, month, 0) gives last day of that month
  return new Date(year, month, 0).getDate();
}

/**
 * Adds (or subtracts) months from a date.
 * Handles day overflow by clamping to the last day of the target month.
 *
 * @param date - Starting date
 * @param months - Number of months to add (negative to subtract)
 * @returns New Date with months added
 *
 * @example
 * ```typescript
 * addMonths(new Date(2025, 0, 15), 1)   // Feb 15, 2025
 * addMonths(new Date(2025, 0, 31), 1)   // Feb 28, 2025 (clamped)
 * addMonths(new Date(2024, 0, 31), 1)   // Feb 29, 2024 (leap year, clamped)
 * addMonths(new Date(2025, 2, 31), -1)  // Feb 28, 2025 (clamped)
 * ```
 */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const originalDay = result.getDate();

  // Set to first of month to avoid overflow issues during month calculation
  result.setDate(1);
  result.setMonth(result.getMonth() + months);

  // Get the number of days in the target month
  const daysInTargetMonth = getDaysInMonth(result.getFullYear(), result.getMonth() + 1);

  // Set the day, clamping to the last day of the month if necessary
  result.setDate(Math.min(originalDay, daysInTargetMonth));

  return result;
}

// ============================================================================
// Upcoming View Utilities
// ============================================================================

/**
 * Gets an array of the next 7 date keys starting from today.
 * Date keys are in YYYY-MM-DD format (local timezone).
 *
 * @param now - Reference date (defaults to current date)
 * @returns Array of 7 date keys from today through today+6
 *
 * @example
 * ```typescript
 * // If today is Jan 15, 2025
 * getNext7DateKeys()  // ["2025-01-15", "2025-01-16", ..., "2025-01-21"]
 * ```
 */
export function getNext7DateKeys(now: Date = new Date()): string[] {
  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, i) => formatISODate(addDays(today, i)));
}

/**
 * Formats a date key for display in the upcoming view.
 * Returns "Today", "Tomorrow", or day name with date (e.g., "Wednesday, Jan 22").
 *
 * @param dateKey - Date key in YYYY-MM-DD format
 * @param now - Reference date (defaults to current date)
 * @returns Formatted label for the date
 *
 * @example
 * ```typescript
 * // If today is Jan 15, 2025
 * formatUpcomingDateLabel("2025-01-15")  // "Today"
 * formatUpcomingDateLabel("2025-01-16")  // "Tomorrow"
 * formatUpcomingDateLabel("2025-01-17")  // "Friday, Jan 17"
 * ```
 */
export function formatUpcomingDateLabel(dateKey: string, now: Date = new Date()): string {
  const date = parseLocalDateKey(dateKey);
  if (!date) return dateKey;

  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);

  if (isSameDay(date, today)) return 'Today';
  if (isSameDay(date, tomorrow)) return 'Tomorrow';

  // Format as "Wednesday, Jan 22"
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = String(date.getDate());
  return `${weekday}, ${month} ${day}`;
}

/**
 * Parses a local date key (YYYY-MM-DD) back to a Date at local midnight.
 * Returns null if the date key is invalid.
 *
 * @param dateKey - Date key in YYYY-MM-DD format
 * @returns Date at local midnight, or null if invalid
 *
 * @example
 * ```typescript
 * parseLocalDateKey("2025-01-15")  // Date at Jan 15, 2025 00:00:00 local
 * parseLocalDateKey("invalid")     // null
 * ```
 */
export function parseLocalDateKey(dateKey: string): Date | null {
  return parseISODate(dateKey);
}

/**
 * Checks if a task is eligible for active views (not archived, not done).
 * Tasks that are done or archived should not appear in Inbox, Today, Upcoming, etc.
 *
 * @param status - Task status to check
 * @returns true if task is eligible for active views
 */
export function isTaskEligibleForActiveViews(status: string): boolean {
  return status !== 'archived' && status !== 'done';
}

// ============================================================================
// Completed View Utilities
// ============================================================================

/**
 * Returns the cutoff timestamp (epoch ms) for the completed view.
 * Uses local calendar days: startOfDay(today - COMPLETED_LOOKBACK_DAYS).
 *
 * @param now - Reference date (defaults to current date)
 * @returns Epoch milliseconds for the cutoff date
 */
export function getCompletedCutoffMs(now: Date = new Date()): number {
  const cutoff = addDays(now, -COMPLETED_LOOKBACK_DAYS);
  return startOfDay(cutoff).getTime();
}

/**
 * Checks if a completedAt date string is within the lookback window.
 * Returns false for null, undefined, or invalid date strings.
 *
 * @param completedAt - ISO timestamp string or null/undefined
 * @param cutoffMs - Cutoff timestamp from getCompletedCutoffMs (optional, computed if not provided)
 * @param now - Reference date for computing cutoff (defaults to current date)
 * @returns true if the completedAt date is within the lookback window
 *
 * @example
 * ```typescript
 * isWithinLast30Days('2025-01-10T10:00:00Z')  // true if within 30 days
 * isWithinLast30Days(null)                    // false
 * isWithinLast30Days('invalid')               // false
 * ```
 */
export function isWithinLast30Days(
  completedAt: string | null | undefined,
  cutoffMs?: number,
  now: Date = new Date()
): boolean {
  if (!completedAt) return false;

  const timestamp = Date.parse(completedAt);
  if (Number.isNaN(timestamp)) return false;

  const cutoff = cutoffMs ?? getCompletedCutoffMs(now);
  return timestamp >= cutoff;
}

/**
 * Parses completedAt to epoch ms. Returns null if invalid.
 *
 * @param completedAt - ISO timestamp string or null/undefined
 * @returns Epoch milliseconds or null if invalid
 */
export function parseCompletedAt(completedAt: string | null | undefined): number | null {
  if (!completedAt) return null;
  const timestamp = Date.parse(completedAt);
  return Number.isNaN(timestamp) ? null : timestamp;
}

/**
 * Formats completion date for display.
 * Returns "Today", "Yesterday", "N days ago", or "Mon D" format.
 *
 * @param completedAt - ISO timestamp string
 * @param now - Reference date (defaults to current date)
 * @returns Formatted completion date string
 *
 * @example
 * ```typescript
 * formatCompletedDate('2025-01-15T10:00:00Z', now)  // "Today" if today is Jan 15
 * formatCompletedDate('2025-01-14T10:00:00Z', now)  // "Yesterday"
 * formatCompletedDate('2025-01-12T10:00:00Z', now)  // "3 days ago"
 * formatCompletedDate('2025-01-05T10:00:00Z', now)  // "Jan 5"
 * ```
 */
export function formatCompletedDate(completedAt: string, now: Date = new Date()): string {
  const timestamp = Date.parse(completedAt);
  if (Number.isNaN(timestamp)) return 'Unknown';

  const completedDate = new Date(timestamp);
  const todayStart = startOfDay(now);
  const completedDayStart = startOfDay(completedDate);

  const diffMs = todayStart.getTime() - completedDayStart.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7 && diffDays > 0) return `${String(diffDays)} days ago`;

  // For older dates, use "Mon D" format using Intl APIs
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(completedDate);
}
