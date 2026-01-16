import { memo, useCallback, useId, type ChangeEvent } from 'react';
import { Calendar, Clock, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatISODate, addDays, getTodayString } from '../../lib/utils/dates';

export interface DatePickerProps {
  /** Due date in YYYY-MM-DD format (local date) or null */
  dueDate: string | null;
  /** Due time in HH:mm format or null */
  dueTime: string | null;
  /** Callback when date or time changes */
  onChange: (dueDate: string | null, dueTime: string | null) => void;
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * DatePicker allows users to select a due date and optionally a due time.
 *
 * Features:
 * - Native date input with decorative calendar icon
 * - Time input that's visible but disabled until a date is set
 * - Quick date shortcuts (Today, Tomorrow, Next Week, No Date)
 * - Clear buttons for date and time
 * - Full keyboard accessibility
 * - Dark mode support
 *
 * Design decisions:
 * - Time is only enabled when a date is set (dueTime requires dueDate)
 * - Changing date preserves existing time
 * - Clearing date also clears time
 * - Uses native HTML5 inputs for accessibility and mobile support
 * - Defensively handles invalid props (time without date treated as empty)
 */
export const DatePicker = memo(function DatePicker({
  dueDate,
  dueTime,
  onChange,
  disabled = false,
  className,
}: DatePickerProps) {
  // Generate unique IDs for accessibility
  const dateInputId = useId();
  const timeInputId = useId();
  const timeHelperId = useId();

  // Normalize props: treat dueTime as empty if there's no dueDate
  const normalizedDate = dueDate ?? '';
  const normalizedTime = dueDate && dueTime ? dueTime : '';
  const hasDate = normalizedDate !== '';

  // Handle date input change
  const handleDateChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      if (value === '') {
        // Clearing date clears both date and time
        onChange(null, null);
      } else {
        // Changing date preserves existing time
        onChange(value, dueTime);
      }
    },
    [onChange, dueTime]
  );

  // Handle clearing date (clears both date and time)
  const handleClearDate = useCallback(() => {
    onChange(null, null);
  }, [onChange]);

  // Handle time input change
  const handleTimeChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      // Convert empty string to null
      onChange(dueDate, value === '' ? null : value);
    },
    [onChange, dueDate]
  );

  // Handle clearing time only (preserves date)
  const handleClearTime = useCallback(() => {
    onChange(dueDate, null);
  }, [onChange, dueDate]);

  // Quick date shortcuts
  const handleTodayClick = useCallback(() => {
    onChange(getTodayString(), dueTime);
  }, [onChange, dueTime]);

  const handleTomorrowClick = useCallback(() => {
    const tomorrow = addDays(new Date(), 1);
    onChange(formatISODate(tomorrow), dueTime);
  }, [onChange, dueTime]);

  const handleNextWeekClick = useCallback(() => {
    const nextWeek = addDays(new Date(), 7);
    onChange(formatISODate(nextWeek), dueTime);
  }, [onChange, dueTime]);

  const handleNoDateClick = useCallback(() => {
    // No Date clears both date and time
    onChange(null, null);
  }, [onChange]);

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* Date input section */}
      <div className="flex flex-col gap-2">
        <label htmlFor={dateInputId} className="text-xs font-medium text-content-muted uppercase">
          Due Date
        </label>
        <div className="relative">
          {/* Decorative calendar icon */}
          <Calendar
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={dateInputId}
            type="date"
            value={normalizedDate}
            onChange={handleDateChange}
            disabled={disabled}
            aria-label="Due date"
            className={cn(
              'w-full pl-10 pr-10 py-2 rounded-md',
              'bg-surface-primary border border-surface-tertiary',
              'text-sm text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              // Dark mode input styling
              'dark:bg-surface-primary dark:[color-scheme:dark]',
              // Min touch target
              'min-h-[44px]'
            )}
          />
          {/* Clear date button */}
          {hasDate && !disabled && (
            <button
              type="button"
              onClick={handleClearDate}
              aria-label="Clear due date"
              className={cn(
                'absolute right-2 top-1/2 -translate-y-1/2',
                'p-1 rounded',
                'text-content-muted hover:text-content-primary',
                'hover:bg-surface-secondary',
                'transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
              )}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick date shortcuts */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleTodayClick}
            disabled={disabled}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium',
              'bg-surface-secondary text-content-secondary',
              'hover:bg-surface-tertiary hover:text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              // Min touch target
              'min-h-[44px] min-w-[44px]'
            )}
          >
            Today
          </button>
          <button
            type="button"
            onClick={handleTomorrowClick}
            disabled={disabled}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium',
              'bg-surface-secondary text-content-secondary',
              'hover:bg-surface-tertiary hover:text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'min-h-[44px] min-w-[44px]'
            )}
          >
            Tomorrow
          </button>
          <button
            type="button"
            onClick={handleNextWeekClick}
            disabled={disabled}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium',
              'bg-surface-secondary text-content-secondary',
              'hover:bg-surface-tertiary hover:text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'min-h-[44px] min-w-[44px]'
            )}
          >
            Next Week
          </button>
          <button
            type="button"
            onClick={handleNoDateClick}
            disabled={disabled}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium',
              'bg-surface-secondary text-content-secondary',
              'hover:bg-surface-tertiary hover:text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'min-h-[44px] min-w-[44px]'
            )}
          >
            No Date
          </button>
        </div>
      </div>

      {/* Time input section */}
      <div className="flex flex-col gap-2">
        <label htmlFor={timeInputId} className="text-xs font-medium text-content-muted uppercase">
          Due Time
        </label>
        <div className="relative">
          {/* Decorative clock icon */}
          <Clock
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={timeInputId}
            type="time"
            value={normalizedTime}
            onChange={handleTimeChange}
            disabled={disabled || !hasDate}
            aria-label="Due time"
            aria-describedby={!hasDate ? timeHelperId : undefined}
            className={cn(
              'w-full pl-10 pr-10 py-2 rounded-md',
              'bg-surface-primary border border-surface-tertiary',
              'text-sm text-content-primary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              // Dark mode input styling
              'dark:bg-surface-primary dark:[color-scheme:dark]',
              // Min touch target
              'min-h-[44px]'
            )}
          />
          {/* Clear time button */}
          {hasDate && normalizedTime && !disabled && (
            <button
              type="button"
              onClick={handleClearTime}
              aria-label="Clear due time"
              className={cn(
                'absolute right-2 top-1/2 -translate-y-1/2',
                'p-1 rounded',
                'text-content-muted hover:text-content-primary',
                'hover:bg-surface-secondary',
                'transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
              )}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {/* Helper text when time is disabled */}
        {!hasDate && (
          <p id={timeHelperId} className="text-xs text-content-muted">
            Set a date first to add a time
          </p>
        )}
      </div>
    </div>
  );
});

DatePicker.displayName = 'DatePicker';
