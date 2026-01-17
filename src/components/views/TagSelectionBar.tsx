// src/components/views/TagSelectionBar.tsx
import { useRef, useState, useCallback } from 'react';
import { X } from 'lucide-react';
import { TagChip } from '@/components/ui/TagChip';
import { Button, Icon } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { TagInfo } from '@/stores/selectors';

export interface TagSelectionBarProps {
  /** All available tags with counts */
  tags: TagInfo[];
  /** Currently selected tags (canonical form) */
  selectedTags: string[];
  /** Check if a tag is selected */
  isTagSelected: (canonicalTag: string) => boolean;
  /** Toggle tag selection */
  onToggle: (canonicalTag: string) => void;
  /** Clear all selected tags */
  onClear: () => void;
  /** Count of tasks without tags */
  untaggedCount: number;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * TagSelectionBar component for selecting and filtering by tags.
 *
 * Features:
 * - Displays all available tags as clickable chips
 * - Shows task count for each tag
 * - Supports multi-tag selection with clear visual feedback
 * - Keyboard navigation with arrow keys (roving tabindex)
 * - Clear selection button when tags are selected
 * - Shows untagged task count information
 *
 * @example
 * ```tsx
 * <TagSelectionBar
 *   tags={allTags}
 *   selectedTags={selectedTags}
 *   isTagSelected={isTagSelected}
 *   onToggle={toggleTag}
 *   onClear={clearSelection}
 *   untaggedCount={5}
 * />
 * ```
 */
export function TagSelectionBar({
  tags,
  selectedTags,
  isTagSelected,
  onToggle,
  onClear,
  untaggedCount,
  className,
  'data-testid': testId = 'tag-selection-bar',
}: TagSelectionBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [focusIndex, setFocusIndex] = useState(0);

  // Handle keyboard navigation with roving tabindex
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (tags.length === 0) return;

      let newIndex = focusIndex;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault();
          newIndex = Math.min(focusIndex + 1, tags.length - 1);
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          newIndex = Math.max(focusIndex - 1, 0);
          break;
        case 'Home':
          e.preventDefault();
          newIndex = 0;
          break;
        case 'End':
          e.preventDefault();
          newIndex = tags.length - 1;
          break;
        default:
          return;
      }

      setFocusIndex(newIndex);

      // Focus the new element
      const container = containerRef.current;
      if (container) {
        const buttons = container.querySelectorAll<HTMLButtonElement>('[role="option"]');
        buttons[newIndex]?.focus();
      }
    },
    [focusIndex, tags.length]
  );

  // Handle tag click - update focus index and toggle
  const handleTagClick = useCallback(
    (canonicalTag: string, index: number) => {
      setFocusIndex(index);
      onToggle(canonicalTag);
    },
    [onToggle]
  );

  // Empty state
  if (tags.length === 0) {
    return (
      <div className={cn('py-3', className)} data-testid={testId}>
        <p className="text-sm text-content-muted">
          No tags found. Add tags to tasks to see them here.
          {untaggedCount > 0 && (
            <span className="ml-1">
              ({untaggedCount} untagged task{untaggedCount !== 1 ? 's' : ''})
            </span>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)} data-testid={testId}>
      {/* Tag chips with roving tabindex */}
      <div
        ref={containerRef}
        role="listbox"
        aria-label="Tag filters"
        aria-multiselectable="true"
        tabIndex={0}
        className="flex flex-wrap gap-2"
        onKeyDown={handleKeyDown}
        data-testid={`${testId}-chips`}
      >
        {tags.map((tag, index) => (
          <div key={tag.canonical} role="option" aria-selected={isTagSelected(tag.canonical)}>
            <TagChip
              tag={tag.display}
              count={tag.count}
              selected={isTagSelected(tag.canonical)}
              onClick={() => handleTagClick(tag.canonical, index)}
              tabIndex={index === focusIndex ? 0 : -1}
              data-testid={`${testId}-tag-${tag.canonical}`}
            />
          </div>
        ))}
      </div>

      {/* Selection info and clear button */}
      <div className="flex items-center gap-3 flex-wrap">
        {selectedTags.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-accent hover:text-accent/80"
            data-testid={`${testId}-clear`}
          >
            <Icon icon={X} size="sm" />
            Clear selection ({selectedTags.length} selected)
          </Button>
        )}

        {untaggedCount > 0 && (
          <p className="text-sm text-content-muted" data-testid={`${testId}-untagged-count`}>
            {untaggedCount} task{untaggedCount !== 1 ? 's' : ''} without tags
          </p>
        )}
      </div>
    </div>
  );
}

TagSelectionBar.displayName = 'TagSelectionBar';

export default TagSelectionBar;
