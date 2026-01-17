// src/components/views/TagCloud.tsx
import { useMemo } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button, Icon } from '@/components/ui';

/**
 * Tag data for rendering in the cloud.
 */
export interface TagCloudItem {
  /** Tag name for display */
  name: string;
  /** Canonical (lowercase) tag key */
  canonical: string;
  /** Number of tasks with this tag */
  count: number;
}

export interface TagCloudProps {
  /** Array of tags with counts to display */
  tags: TagCloudItem[];
  /** Handler when a tag is clicked (for filtering) */
  onTagClick: (canonical: string) => void;
  /** Handler for tag actions (rename/delete) */
  onTagAction?: (canonical: string, action: 'rename' | 'delete') => void;
  /** Currently selected tag canonical names */
  selectedTags?: string[];
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/** Minimum font size in pixels */
const MIN_FONT_SIZE = 14;

/** Maximum font size in pixels */
const MAX_FONT_SIZE = 32;

/**
 * Calculates font size for a tag based on its count relative to others.
 * Uses logarithmic scaling for a more natural distribution.
 * Safely handles edge cases (single tag, equal counts, zero counts).
 *
 * @param count - The tag's task count
 * @param minCount - Minimum count across all tags
 * @param maxCount - Maximum count across all tags
 * @returns Font size in pixels
 */
function calculateFontSize(count: number, minCount: number, maxCount: number): number {
  // Handle degenerate cases
  if (minCount === maxCount || maxCount <= 0) {
    return (MIN_FONT_SIZE + MAX_FONT_SIZE) / 2;
  }

  // Safe logarithmic scaling
  const minLog = Math.log(Math.max(1, minCount));
  const maxLog = Math.log(Math.max(1, maxCount));
  const countLog = Math.log(Math.max(1, count));

  if (maxLog === minLog) {
    return (MIN_FONT_SIZE + MAX_FONT_SIZE) / 2;
  }

  const normalized = (countLog - minLog) / (maxLog - minLog);
  return Math.round(MIN_FONT_SIZE + normalized * (MAX_FONT_SIZE - MIN_FONT_SIZE));
}

/**
 * TagCloud component displays tags as a cloud visualization.
 *
 * Features:
 * - Tag size reflects task count (larger = more tasks)
 * - Logarithmic scaling for natural distribution
 * - Click to filter by tag
 * - Action menu for rename/delete (optional)
 * - Keyboard accessible (tab navigation, Enter/Space to activate)
 * - Selected state highlighting
 *
 * @example
 * ```tsx
 * <TagCloud
 *   tags={[
 *     { name: 'work', canonical: 'work', count: 10 },
 *     { name: 'urgent', canonical: 'urgent', count: 5 },
 *   ]}
 *   onTagClick={(tag) => console.log('Clicked:', tag)}
 *   onTagAction={(tag, action) => console.log(action, tag)}
 *   selectedTags={['work']}
 * />
 * ```
 */
export function TagCloud({
  tags,
  onTagClick,
  onTagAction,
  selectedTags = [],
  className,
  'data-testid': testId = 'tag-cloud',
}: TagCloudProps) {
  // Compute min/max counts for scaling
  const { minCount, maxCount } = useMemo(() => {
    if (tags.length === 0) {
      return { minCount: 0, maxCount: 0 };
    }
    const counts = tags.map((t) => t.count);
    return {
      minCount: Math.min(...counts),
      maxCount: Math.max(...counts),
    };
  }, [tags]);

  // Create selected set for O(1) lookup
  const selectedSet = useMemo(() => new Set(selectedTags), [selectedTags]);

  // Handle action menu click (prevent propagation to avoid tag click)
  const handleActionClick = (
    e: React.MouseEvent,
    canonical: string,
    action: 'rename' | 'delete'
  ) => {
    e.stopPropagation();
    onTagAction?.(canonical, action);
  };

  // Empty state
  if (tags.length === 0) {
    return (
      <div
        className={cn('flex items-center justify-center py-12 text-content-secondary', className)}
        data-testid={`${testId}-empty`}
      >
        <p>No tags found</p>
      </div>
    );
  }

  return (
    <div
      className={cn('flex flex-wrap gap-3 p-4', className)}
      data-testid={testId}
      role="list"
      aria-label="Tag cloud"
    >
      {tags.map((tag) => {
        const fontSize = calculateFontSize(tag.count, minCount, maxCount);
        const isSelected = selectedSet.has(tag.canonical);

        return (
          <div
            key={tag.canonical}
            className="group relative inline-flex items-center"
            role="listitem"
            data-testid={`${testId}-item-${tag.canonical}`}
          >
            <button
              type="button"
              onClick={() => onTagClick(tag.canonical)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full',
                'transition-colors duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
                isSelected
                  ? 'bg-accent text-white'
                  : 'bg-surface-secondary hover:bg-surface-tertiary text-content'
              )}
              style={{ fontSize: `${String(fontSize)}px` }}
              aria-label={`${tag.name}, ${String(tag.count)} task${tag.count !== 1 ? 's' : ''}`}
              aria-pressed={isSelected}
              data-testid={`${testId}-tag-${tag.canonical}`}
            >
              <span className="whitespace-nowrap">{tag.name}</span>
              <span
                className={cn(
                  'text-xs px-1.5 py-0.5 rounded-full tabular-nums',
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-content-muted'
                )}
              >
                {tag.count}
              </span>
            </button>

            {/* Action menu button (visible on hover/focus) */}
            {onTagAction && (
              <div className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity ml-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={(e) => handleActionClick(e, tag.canonical, 'rename')}
                  aria-label={`Actions for ${tag.name}`}
                  data-testid={`${testId}-action-${tag.canonical}`}
                >
                  <Icon icon={MoreHorizontal} size="sm" />
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

TagCloud.displayName = 'TagCloud';

export default TagCloud;
