// src/lib/utils/index.ts

// UUID utilities
export { generateUUID, isValidUUID, parseUUID, type UUID } from './uuid';

// Slug utilities
export { generateSlug, generateTagSlug, generateProjectSlug } from './slug';

// Date utilities
export {
  // Constants
  DEFAULT_UPCOMING_DAYS,
  // Core helpers
  normalizeToDate,
  startOfDay,
  endOfDay,
  // Validation
  isValidISODate,
  isValidTime,
  // Parsing
  parseISODate,
  parseTime,
  combineDateAndTime,
  // Formatting
  formatISODate,
  formatTime,
  formatDisplayTime,
  getRelativeDayLabel,
  formatDisplayDate,
  formatRelativeDate,
  // Comparison
  isToday,
  isTomorrow,
  isYesterday,
  isOverdue,
  isTaskOverdue,
  isUpcoming,
  isSameDay,
  isPast,
  isFuture,
  // Calculation
  addDays,
  getDaysDifference,
  getWeekday,
  getWeekdayName,
} from './dates';
