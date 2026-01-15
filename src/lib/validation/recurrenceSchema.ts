// src/lib/validation/recurrenceSchema.ts

import { z } from 'zod';
import type {
  DailyRecurrence,
  WeeklyRecurrence,
  MonthlyByDateRecurrence,
  MonthlyByWeekdayRecurrence,
  CustomRecurrence,
  RecurrenceRule,
} from '@/types';
import { positiveIntegerSchema, isoDateSchema } from './helpers';

/**
 * Days of the week enum values.
 */
export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

/**
 * Week ordinal enum values for monthly recurrence.
 */
export const WEEK_ORDINALS = ['first', 'second', 'third', 'fourth', 'last'] as const;

/**
 * Schema for day of week validation.
 */
export const dayOfWeekSchema = z.enum(DAYS_OF_WEEK);

/**
 * Schema for week ordinal validation.
 */
export const weekOrdinalSchema = z.enum(WEEK_ORDINALS);

/**
 * Schema for daily recurrence pattern.
 * - type: 'daily'
 * - interval: positive integer (every N days)
 */
export const dailyRecurrenceSchema = z.object({
  type: z.literal('daily'),
  interval: positiveIntegerSchema,
});

/**
 * Schema for weekly recurrence pattern.
 * - type: 'weekly'
 * - interval: positive integer (every N weeks)
 * - daysOfWeek: at least one day required
 */
export const weeklyRecurrenceSchema = z.object({
  type: z.literal('weekly'),
  interval: positiveIntegerSchema,
  daysOfWeek: z
    .array(dayOfWeekSchema)
    .min(1, { message: 'At least one day of week is required' })
    .max(7, { message: 'Cannot have more than 7 days' }),
});

/**
 * Schema for monthly recurrence by specific day of month.
 * - type: 'monthly-date'
 * - interval: positive integer (every N months)
 * - dayOfMonth: 1-31 or 'last'
 */
export const monthlyByDateRecurrenceSchema = z.object({
  type: z.literal('monthly-date'),
  interval: positiveIntegerSchema,
  dayOfMonth: z.union([
    z
      .number()
      .int()
      .min(1, { message: 'Day of month must be between 1 and 31' })
      .max(31, { message: 'Day of month must be between 1 and 31' }),
    z.literal('last'),
  ]),
});

/**
 * Schema for monthly recurrence by weekday (e.g., "second Tuesday").
 * - type: 'monthly-weekday'
 * - interval: positive integer (every N months)
 * - weekOrdinal: 'first' | 'second' | 'third' | 'fourth' | 'last'
 * - dayOfWeek: day of the week
 */
export const monthlyByWeekdayRecurrenceSchema = z.object({
  type: z.literal('monthly-weekday'),
  interval: positiveIntegerSchema,
  weekOrdinal: weekOrdinalSchema,
  dayOfWeek: dayOfWeekSchema,
});

/**
 * Cron expression regex for basic format validation.
 * Validates 5 space-separated fields (minute, hour, day, month, weekday).
 *
 * NOTE: This performs format validation only. Semantic validation
 * (valid ranges, special characters) is handled in recurrence utilities (Chunk 1.7).
 */
const CRON_REGEX = /^\S+\s+\S+\s+\S+\s+\S+\s+\S+$/;

/**
 * Schema for custom recurrence using cron-like expression.
 * - type: 'custom'
 * - cronExpression: 5 space-separated fields
 *
 * Format validation only; semantic validation in recurrence utilities (Chunk 1.7).
 */
export const customRecurrenceSchema = z.object({
  type: z.literal('custom'),
  cronExpression: z.string().regex(CRON_REGEX, {
    message:
      'Cron expression must have exactly 5 space-separated fields (minute hour day month weekday)',
  }),
});

/**
 * Discriminated union of all recurrence rule types.
 * Uses the 'type' field as the discriminator.
 */
export const recurrenceRuleSchema = z.discriminatedUnion('type', [
  dailyRecurrenceSchema,
  weeklyRecurrenceSchema,
  monthlyByDateRecurrenceSchema,
  monthlyByWeekdayRecurrenceSchema,
  customRecurrenceSchema,
]);

/**
 * Schema for recurrence rule with optional end date.
 * Used when creating/editing recurrence with scheduling bounds.
 */
export const recurrenceWithEndDateSchema = z.intersection(
  recurrenceRuleSchema,
  z.object({
    endDate: isoDateSchema.optional(),
  })
);

// Compile-time type alignment checks
const _dailyTypeCheck: DailyRecurrence = {} as z.infer<typeof dailyRecurrenceSchema>;
const _weeklyTypeCheck: WeeklyRecurrence = {} as z.infer<typeof weeklyRecurrenceSchema>;
const _monthlyByDateTypeCheck: MonthlyByDateRecurrence = {} as z.infer<
  typeof monthlyByDateRecurrenceSchema
>;
const _monthlyByWeekdayTypeCheck: MonthlyByWeekdayRecurrence = {} as z.infer<
  typeof monthlyByWeekdayRecurrenceSchema
>;
const _customTypeCheck: CustomRecurrence = {} as z.infer<typeof customRecurrenceSchema>;
const _recurrenceRuleTypeCheck: RecurrenceRule = {} as z.infer<typeof recurrenceRuleSchema>;

// Export inferred types
export type DailyRecurrenceInput = z.infer<typeof dailyRecurrenceSchema>;
export type WeeklyRecurrenceInput = z.infer<typeof weeklyRecurrenceSchema>;
export type MonthlyByDateRecurrenceInput = z.infer<typeof monthlyByDateRecurrenceSchema>;
export type MonthlyByWeekdayRecurrenceInput = z.infer<typeof monthlyByWeekdayRecurrenceSchema>;
export type CustomRecurrenceInput = z.infer<typeof customRecurrenceSchema>;
export type RecurrenceRuleInput = z.infer<typeof recurrenceRuleSchema>;
