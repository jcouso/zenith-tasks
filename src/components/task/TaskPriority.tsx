import { memo } from 'react';
import { cn } from '../../lib/cn';
import type { TaskPriority as Priority } from '../../types/task';

export interface TaskPriorityProps {
  /** Priority level to display */
  priority: Priority;
  /** Whether to show the label text (e.g., "P1") alongside the indicator */
  showLabel?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/** Priority indicator configuration */
const priorityConfig = {
  p1: {
    color: 'bg-red-500',
    label: 'P1',
    srText: 'Priority 1 - Urgent',
  },
  p2: {
    color: 'bg-orange-500',
    label: 'P2',
    srText: 'Priority 2 - High',
  },
  p3: {
    color: 'bg-blue-500',
    label: 'P3',
    srText: 'Priority 3 - Medium',
  },
  p4: {
    color: 'bg-gray-400',
    label: 'P4',
    srText: 'Priority 4 - Low',
  },
} as const;

/**
 * TaskPriority displays a visual priority indicator for a task.
 *
 * Features:
 * - Colored dot indicator for each priority level
 * - Optional text label (P1-P4)
 * - Screen reader accessible with descriptive text
 * - Memoized for performance
 *
 * @example
 * ```tsx
 * // Just the indicator
 * <TaskPriority priority="p1" />
 *
 * // With label
 * <TaskPriority priority="p1" showLabel />
 * ```
 */
export const TaskPriority = memo(function TaskPriority({
  priority,
  showLabel = false,
  className,
}: TaskPriorityProps) {
  const config = priorityConfig[priority];

  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      role="img"
      aria-label={config.srText}
    >
      <span className={cn('w-2 h-2 rounded-full shrink-0', config.color)} aria-hidden="true" />
      {showLabel && (
        <span className="text-xs font-medium text-content-secondary">{config.label}</span>
      )}
    </span>
  );
});

TaskPriority.displayName = 'TaskPriority';
