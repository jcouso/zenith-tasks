import { memo } from 'react';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';

export interface TaskTagsProps {
  /** Array of tag strings to display */
  tags?: readonly string[] | null;
  /** Maximum number of tags to show before overflow indicator (default: 3) */
  maxVisible?: number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * TaskTags displays a list of tags with an overflow indicator.
 *
 * Features:
 * - Shows up to maxVisible tags with badges
 * - Overflow indicator shows count of hidden tags
 * - Accessible tooltip on overflow with hidden tag names
 * - Safely handles null/undefined/empty arrays
 * - Memoized for performance
 *
 * @example
 * ```tsx
 * // Normal tags display
 * <TaskTags tags={['work', 'urgent', 'project-x']} />
 *
 * // With overflow
 * <TaskTags tags={['a', 'b', 'c', 'd', 'e']} maxVisible={2} />
 * ```
 */
export const TaskTags = memo(function TaskTags({ tags, maxVisible = 3, className }: TaskTagsProps) {
  // Safely handle null/undefined/empty arrays
  const safeTags = tags ?? [];
  if (safeTags.length === 0) return null;

  const visibleTags = safeTags.slice(0, maxVisible);
  const overflowCount = safeTags.length - maxVisible;
  const hiddenTags = safeTags.slice(maxVisible);

  return (
    <span className={cn('inline-flex items-center gap-1 flex-wrap', className)}>
      {visibleTags.map((tag) => (
        <Badge key={tag} variant="default" size="sm">
          {tag}
        </Badge>
      ))}
      {overflowCount > 0 && (
        <span
          className="inline-flex items-center text-xs font-medium px-2 py-0.5 gap-1 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 opacity-70"
          aria-label={`${String(overflowCount)} more tags: ${hiddenTags.join(', ')}`}
        >
          +{overflowCount}
        </span>
      )}
    </span>
  );
});

TaskTags.displayName = 'TaskTags';
