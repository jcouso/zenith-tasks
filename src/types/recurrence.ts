// src/types/recurrence.ts

/** Days of the week */
export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/** Week ordinal for monthly recurrence */
export type WeekOrdinal = 'first' | 'second' | 'third' | 'fourth' | 'last';

/** Daily recurrence pattern */
export interface DailyRecurrence {
  readonly type: 'daily';
  interval: number;
}

/** Weekly recurrence pattern */
export interface WeeklyRecurrence {
  readonly type: 'weekly';
  interval: number;
  daysOfWeek: readonly DayOfWeek[];
}

/** Monthly recurrence - by day of month */
export interface MonthlyByDateRecurrence {
  readonly type: 'monthly-date';
  interval: number;
  dayOfMonth: number | 'last';
}

/** Monthly recurrence - by week day (e.g., "first Monday") */
export interface MonthlyByWeekdayRecurrence {
  readonly type: 'monthly-weekday';
  interval: number;
  weekOrdinal: WeekOrdinal;
  dayOfWeek: DayOfWeek;
}

/** Custom recurrence using cron-like expression */
export interface CustomRecurrence {
  readonly type: 'custom';
  cronExpression: string;
}

/** Union of all recurrence rule types */
export type RecurrenceRule =
  | DailyRecurrence
  | WeeklyRecurrence
  | MonthlyByDateRecurrence
  | MonthlyByWeekdayRecurrence
  | CustomRecurrence;

/** Helper union for monthly types */
export type MonthlyRecurrence = MonthlyByDateRecurrence | MonthlyByWeekdayRecurrence;

/** Type guard for monthly recurrence */
export function isMonthlyRecurrence(rule: RecurrenceRule): rule is MonthlyRecurrence {
  return rule.type === 'monthly-date' || rule.type === 'monthly-weekday';
}
