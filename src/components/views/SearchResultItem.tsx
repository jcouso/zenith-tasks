// src/components/views/SearchResultItem.tsx

import { memo, useCallback } from 'react';
import { FileText, StickyNote } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Checkbox } from '@/components/ui/Checkbox';
import { TaskPriority } from '@/components/task/TaskPriority';
import { TaskDueDate } from '@/components/task/TaskDueDate';
import { TaskTags } from '@/components/task/TaskTags';
import { Highlight } from '@/components/ui/Highlight';
import { Icon } from '@/components/ui/Icon';
import { isTaskOverdue } from '@/lib/utils/dates';
import { getMatchPreview } from '@/lib/utils/search';
import type { SearchResult } from '@/lib/utils/search';

export interface SearchResultItemProps {
  /** The search result containing task and match info */
  result: SearchResult;
  /** Search tokens for highlighting */
  tokens: string[];
  /** Whether this item is currently selected (keyboard navigation) */
  isSelected: boolean;
  /** Tab index for keyboard navigation */
  tabIndex: number;
  /** Unique ID for aria-activedescendant reference */
  id: string;
  /** Callback when the completion checkbox is toggled */
  onToggleComplete: (taskId: string, completed: boolean) => void;
  /** Callback when the row is clicked (opens detail panel) */
  onClick?: (taskId: string) => void;
  /** Callback when the item receives focus */
  onFocus?: () => void;
  /** Additional CSS classes */
  className?: string;
}

/**
 * SearchResultItem displays a single search result with highlighted matches.
 *
 * Features:
 * - Highlighted title matches using Highlight component
 * - Description preview with context around first match
 * - Matched notes indicator
 * - Visual distinction for completed tasks
 * - Overdue styling for incomplete tasks
 * - Checkbox for marking completion
 */
export const SearchResultItem = memo(function SearchResultItem({
  result,
  tokens,
  isSelected,
  tabIndex,
  id,
  onToggleComplete,
  onClick,
  onFocus,
  className,
}: SearchResultItemProps) {
  const { task, matchedFields } = result;

  const isCompleted = !!task.completedAt;
  const overdueFlag = !isCompleted && isTaskOverdue(task.dueDate, task.dueTime);
  const hasDescriptionMatch = matchedFields.includes('description');
  const hasNotesMatch = matchedFields.includes('notes');

  // Get description preview if it matched
  const descriptionPreview =
    hasDescriptionMatch && task.description ? getMatchPreview(task.description, tokens) : null;

  // Prevent checkbox click from triggering row click
  const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleCheckedChange = useCallback(
    (checked: boolean) => {
      onToggleComplete(task.id, checked);
    },
    [task.id, onToggleComplete]
  );

  const handleRowClick = useCallback(() => {
    onClick?.(task.id);
  }, [task.id, onClick]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick?.(task.id);
      }
    },
    [task.id, onClick]
  );

  return (
    <div
      id={id}
      role="option"
      aria-selected={isSelected}
      tabIndex={tabIndex}
      onClick={handleRowClick}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      data-selected={isSelected || undefined}
      data-overdue={overdueFlag || undefined}
      data-completed={isCompleted || undefined}
      className={cn(
        // Base styles
        'flex flex-col gap-1 px-3 py-2 rounded-md cursor-pointer',
        'transition-colors duration-150',
        // Focus ring
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        // Hover state
        'hover:bg-surface-secondary',
        // Selection highlight
        isSelected && 'bg-surface-secondary ring-1 ring-accent/20',
        // Overdue styling
        overdueFlag && 'bg-red-50 dark:bg-red-900/10 border-l-2 border-l-red-500',
        // Completed styling
        isCompleted && 'opacity-60',
        className
      )}
      data-testid={`search-result-${task.id}`}
    >
      {/* Main row with checkbox, priority, title, tags, due date */}
      <div className="flex items-center gap-3">
        {/* Checkbox wrapper with click isolation */}
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div onClick={handleCheckboxClick} className="shrink-0">
          <Checkbox
            checked={isCompleted}
            onChange={(e) => handleCheckedChange(e.target.checked)}
            aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'complete'}`}
            size="sm"
          />
        </div>

        {/* Priority indicator */}
        <TaskPriority priority={task.priority} className="shrink-0" />

        {/* Task title with highlighting */}
        <Highlight
          text={task.title}
          tokens={tokens}
          className={cn(
            'flex-1 truncate text-sm',
            isCompleted && 'line-through text-content-muted'
          )}
          data-testid={`search-result-title-${task.id}`}
        />

        {/* Match indicators */}
        <div className="flex items-center gap-1 shrink-0">
          {hasDescriptionMatch && (
            <span title="Matched in description">
              <Icon icon={FileText} size="sm" className="text-content-muted" />
            </span>
          )}
          {hasNotesMatch && (
            <span title="Matched in notes">
              <Icon icon={StickyNote} size="sm" className="text-content-muted" />
            </span>
          )}
        </div>

        {/* Tags */}
        <TaskTags tags={task.tags} maxVisible={2} className="shrink-0 hidden sm:flex" />

        {/* Due date */}
        <TaskDueDate
          dueDate={task.dueDate}
          dueTime={task.dueTime}
          isOverdue={overdueFlag}
          className="shrink-0"
        />
      </div>

      {/* Description preview (if matched) */}
      {descriptionPreview && (
        <div className="ml-11 text-xs text-content-secondary truncate">
          <Highlight text={descriptionPreview} tokens={tokens} />
        </div>
      )}
    </div>
  );
});

SearchResultItem.displayName = 'SearchResultItem';

export default SearchResultItem;
