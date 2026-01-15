// src/lib/validation/index.ts

// ============================================================================
// Helper utilities
// ============================================================================
export type { ValidationError } from './helpers';
export {
  formatZodErrors,
  safeValidate,
  uuidSchema,
  isoDateSchema,
  isoTimestampSchema,
  timeSchema,
  nonEmptyString,
  tagSchema,
  projectNameSchema,
  nonNegativeIntegerSchema,
  positiveIntegerSchema,
} from './helpers';

// ============================================================================
// Subtask schemas
// ============================================================================
export {
  subtaskSchema,
  subtaskInputSchema,
  subtaskUpdateSchema,
  subtasksArraySchema,
  subtaskInputsArraySchema,
} from './subtaskSchema';
export type { SubtaskInput, SubtaskUpdate } from './subtaskSchema';

// ============================================================================
// Recurrence schemas
// ============================================================================
export {
  DAYS_OF_WEEK,
  WEEK_ORDINALS,
  dayOfWeekSchema,
  weekOrdinalSchema,
  dailyRecurrenceSchema,
  weeklyRecurrenceSchema,
  monthlyByDateRecurrenceSchema,
  monthlyByWeekdayRecurrenceSchema,
  customRecurrenceSchema,
  recurrenceRuleSchema,
  recurrenceWithEndDateSchema,
} from './recurrenceSchema';
export type {
  DailyRecurrenceInput,
  WeeklyRecurrenceInput,
  MonthlyByDateRecurrenceInput,
  MonthlyByWeekdayRecurrenceInput,
  CustomRecurrenceInput,
  RecurrenceRuleInput,
} from './recurrenceSchema';

// ============================================================================
// Task schemas
// ============================================================================
export {
  TASK_STATUSES,
  TASK_PRIORITIES,
  taskStatusSchema,
  taskPrioritySchema,
  tagsArraySchema,
  noteSchema,
  noteInputSchema,
  notesArraySchema,
  noteInputsArraySchema,
  taskSchema,
  taskInputSchema,
  taskUpdateSchema,
  createTaskInputSchema,
} from './taskSchema';
export type { TaskInput, TaskUpdate, NoteInput } from './taskSchema';

// ============================================================================
// Import schemas
// ============================================================================
export {
  MAX_IMPORT_TASKS,
  MAX_TEXT_LINES,
  importModeSchema,
  importSourceSchema,
  importOptionsSchema,
  importValidationErrorSchema,
  importValidationResultSchema,
  importNoteSchema,
  importSubtaskSchema,
  importTaskSchema,
  jsonImportSchema,
  todoistDueSchema,
  todoistTaskSchema,
  todoistImportSchema,
  plainTextImportSchema,
  todoistToImportTask,
} from './importSchema';
export type {
  ImportTask,
  JsonImportData,
  TodoistTask,
  TodoistImportData,
  ImportOptions,
  ImportMode,
  ImportSource,
  ImportValidationError,
  ImportValidationResult,
  ImportNote,
  ImportSubtask,
} from './importSchema';
