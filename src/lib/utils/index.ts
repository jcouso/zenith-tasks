// src/lib/utils/index.ts

// UUID utilities
export { generateUUID, isValidUUID, parseUUID, type UUID } from './uuid';

// Slug utilities
export { generateSlug, generateTagSlug, generateProjectSlug } from './slug';

// Tag utilities
export {
  TAG_REGEX,
  MAX_TAG_LENGTH,
  MAX_TAGS_PER_TASK,
  normalizeTag,
  validateTag,
  isDuplicateTag,
  parsePastedTags,
  filterSuggestions,
  type TagValidationResult,
} from './tags';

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

// Keyboard utilities
export {
  isInputElement,
  isModifierKeyPressed,
  isModalOpen,
  shouldIgnoreKeyEvent,
  getKeyCombo,
  parseKeyCombo,
  matchesKeyCombo,
} from './keyboard';

// Focus management utilities
export {
  focusTaskList,
  restoreFocusToList,
  findFirstFocusable,
  findAllFocusable,
  getActiveElement,
  isFocused,
} from './focus';
