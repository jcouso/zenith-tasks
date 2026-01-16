// src/types/index.ts

// Task types
export type {
  TaskStatus,
  TaskPriority,
  Subtask,
  Note,
  Task,
  CreateSubtaskInput,
  CreateNoteInput,
  CreateTaskInput,
  UpdateTaskInput,
} from './task';

// Recurrence types
export type {
  DayOfWeek,
  WeekOrdinal,
  DailyRecurrence,
  WeeklyRecurrence,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  MonthlyRecurrence,
  CustomRecurrence,
  RecurrenceRule,
} from './recurrence';
export { isMonthlyRecurrence } from './recurrence';

// View types
export type {
  ViewId,
  ViewDefinition,
  SortDirection,
  SortField,
  SortConfig,
  DateRangeFilter,
  TaskFilter,
  ViewConfig,
  TaskGroup,
} from './views';

// UI types
export type { ThemePreference, UIState, UIActions } from './ui';

// Keyboard types
export type { KeyboardScope, ShortcutDefinition, ActiveOverlay } from './keyboard';
export { SCOPE_PRIORITY, Keys } from './keyboard';

// Error types
export type {
  CrashReport,
  ErrorBoundaryProps,
  ErrorBoundaryState,
  ErrorFallbackProps,
} from './error';

// Constants
export { TASK_CONSTRAINTS, PRIORITY_ORDER, DEFAULT_SORT } from './constants';

// Re-export UUID type from utils for convenience
export type { UUID } from '@/lib/utils/uuid';

// Drag and Drop types
export type { DragType, DragPayload, DndProviderProps } from './dnd';
