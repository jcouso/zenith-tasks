// src/components/ui/TagChip.tsx
import { cn } from '@/lib/cn';

export interface TagChipProps {
  /** Tag display text */
  tag: string;
  /** Number of tasks with this tag */
  count?: number;
  /** Whether the chip is currently selected */
  selected?: boolean;
  /** Click handler for toggling selection */
  onClick?: () => void;
  /** Tab index for keyboard navigation */
  tabIndex?: number;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * TagChip component for displaying and selecting tags.
 *
 * Used in the Tags View for multi-tag selection filtering.
 * Supports selected/unselected states with clear visual distinction.
 * Includes accessible ARIA attributes for screen readers.
 *
 * @example
 * ```tsx
 * <TagChip
 *   tag="work"
 *   count={5}
 *   selected={isTagSelected('work')}
 *   onClick={() => toggleTag('work')}
 * />
 * ```
 */
export function TagChip({
  tag,
  count,
  selected = false,
  onClick,
  tabIndex = 0,
  className,
  'data-testid': testId,
}: TagChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={tabIndex}
      aria-pressed={selected}
      data-testid={testId}
      className={cn(
        // Base styles
        'inline-flex items-center gap-1.5',
        'px-3 py-1.5 rounded-full',
        'text-sm font-medium',
        'transition-colors duration-150',
        // Focus styles
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent',
        // Selected state
        selected
          ? [
              'bg-accent text-white',
              'hover:bg-accent/90',
              'dark:bg-accent dark:text-white dark:hover:bg-accent/90',
            ]
          : [
              'bg-gray-100 text-gray-700',
              'hover:bg-gray-200',
              'dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700',
            ],
        className
      )}
    >
      <span className="truncate max-w-[150px]">{tag}</span>
      {count !== undefined && (
        <span
          className={cn(
            'text-xs tabular-nums',
            selected ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'
          )}
        >
          ({count})
        </span>
      )}
    </button>
  );
}

TagChip.displayName = 'TagChip';

export default TagChip;
