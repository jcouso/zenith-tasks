import { memo } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Icon } from '../ui/Icon';
import { formatDisplayDate, formatDisplayTime } from '../../lib/utils/dates';

export interface TaskDueDateProps {
  /** ISO date string (YYYY-MM-DD) */
  dueDate: string | null | undefined;
  /** Time string (HH:mm), only used if dueDate is set */
  dueTime?: string | null;
  /** Whether the task is overdue (computed by parent to avoid recalculation) */
  isOverdue: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * TaskDueDate displays a formatted due date with optional time.
 *
 * Features:
 * - Shows relative dates (Today, Tomorrow) when applicable
 * - Displays overdue dates in red/danger styling
 * - Includes calendar icon for visual clarity
 * - Memoized for performance
 *
 * @example
 * ```tsx
 * // Normal due date
 * <TaskDueDate dueDate="2025-01-20" isOverdue={false} />
 *
 * // Overdue with time
 * <TaskDueDate dueDate="2025-01-14" dueTime="10:00" isOverdue={true} />
 * ```
 */
export const TaskDueDate = memo(function TaskDueDate({
  dueDate,
  dueTime,
  isOverdue,
  className,
}: TaskDueDateProps) {
  if (!dueDate) return null;

  // Format the display date
  const formattedDate = formatDisplayDate(dueDate);
  const formattedTime = dueTime ? formatDisplayTime(dueTime) : null;

  // Combine date and time for display
  const displayText = formattedTime ? `${formattedDate} at ${formattedTime}` : formattedDate;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-sm',
        isOverdue ? 'text-red-600 dark:text-red-400' : 'text-content-secondary',
        className
      )}
      data-overdue={isOverdue || undefined}
    >
      <Icon
        icon={Calendar}
        size="sm"
        className={cn(
          'shrink-0',
          isOverdue ? 'text-red-600 dark:text-red-400' : 'text-content-muted'
        )}
      />
      <span>{displayText}</span>
    </span>
  );
});

TaskDueDate.displayName = 'TaskDueDate';
