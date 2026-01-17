// src/components/views/TagsView.tsx
import { useCallback, useState, useId, useMemo } from 'react';
import { ChevronRight, X, Filter, List, Cloud, Settings2 } from 'lucide-react';
import { useTagsTasks } from '@/hooks/useTagsTasks';
import { useTagsViewMode } from '@/hooks/useViewPreferences';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import { TaskItem } from '@/components/task/TaskItem';
import { EmptyState, Icon, Button, Tooltip } from '@/components/ui';
import { TagSelectionBar } from './TagSelectionBar';
import { TagCloud, type TagCloudItem } from './TagCloud';
import { TagManagementModal } from './TagManagementModal';
import { TagActionMenu } from './TagActionMenu';
import { VIEW_META } from '@/config/viewRegistry';
import { cn } from '@/lib/cn';
import { NO_TAGS_KEY } from '@/utils/tagUtils';

export interface TagsViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * TagsView displays tasks grouped by tags with multi-tag filtering.
 *
 * This view shows:
 * - Tag selection bar for filtering by one or more tags
 * - All non-archived tasks grouped by their tags
 * - "No Tags" section for tasks without tag assignments
 * - Collapsible tag sections with task count badges
 *
 * Features:
 * - Groups sorted alphabetically with "No Tags" last
 * - Tasks within each group sorted by order field
 * - Multi-tag selection with intersection (AND) filtering
 * - Full keyboard navigation support
 * - Task selection and detail panel integration
 * - Groups are collapsed by default (except when filtering)
 */
export function TagsView({ className, 'data-testid': testId = 'tags-view' }: TagsViewProps) {
  const {
    allTags,
    filteredGroups,
    totalCount,
    tagCount,
    untaggedCount,
    isLoading,
    filter,
    selectedTags,
    isTagSelected,
    isFiltering,
    filteredTasks,
  } = useTagsTasks();

  const viewMeta = VIEW_META.tags;
  const baseId = useId();

  // View mode toggle (list vs cloud)
  const [viewMode, setViewMode] = useTagsViewMode();

  // Management modal state
  const [isManagementModalOpen, setIsManagementModalOpen] = useState(false);

  // State for collapsed groups - keyed by tagKey for persistence
  // Start with all groups collapsed by default
  const [expandedMap, setExpandedMap] = useState<Map<string, boolean>>(() => new Map());

  // Convert allTags to TagCloudItem format
  const tagCloudItems: TagCloudItem[] = useMemo(
    () =>
      allTags.map((tag) => ({
        name: tag.display,
        canonical: tag.canonical,
        count: tag.count,
      })),
    [allTags]
  );

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // View store actions for filtering
  const toggleTagInFilter = useViewStore((state) => state.toggleTagInFilter);
  const clearTagsViewFilter = useViewStore((state) => state.clearTagsViewFilter);
  const setTagsViewFilter = useViewStore((state) => state.setTagsViewFilter);

  // Task actions
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);

  // Handle group expand/collapse toggle
  const handleToggleExpand = useCallback((tagKey: string) => {
    setExpandedMap((prev) => {
      const next = new Map(prev);
      const current = prev.get(tagKey) ?? false;
      next.set(tagKey, !current);
      return next;
    });
  }, []);

  // Check if a group is expanded
  const isExpanded = useCallback(
    (tagKey: string) => expandedMap.get(tagKey) ?? false,
    [expandedMap]
  );

  // Handle task click to open detail panel
  const handleTaskClick = useCallback(
    (taskId: string) => {
      setSelectedTaskId(taskId);
      openDetailPanel(taskId);
    },
    [setSelectedTaskId, openDetailPanel]
  );

  // Handle task completion toggle
  const handleToggleComplete = useCallback(
    (taskId: string, completed: boolean) => {
      if (completed) {
        void completeTask(taskId);
      } else {
        void uncompleteTask(taskId);
      }
    },
    [completeTask, uncompleteTask]
  );

  // Handle filter to specific tag (from group header click)
  const handleFilterToTag = useCallback(
    (tagKey: string) => {
      if (tagKey === NO_TAGS_KEY) {
        setTagsViewFilter({ type: 'untagged' });
      } else {
        setTagsViewFilter({ type: 'tag', key: tagKey });
      }
    },
    [setTagsViewFilter]
  );

  // Handle clear filter
  const handleClearFilter = useCallback(() => {
    clearTagsViewFilter();
  }, [clearTagsViewFilter]);

  // Get filter display text
  const getFilterDisplayText = (): string | null => {
    switch (filter.type) {
      case 'all':
        return null;
      case 'untagged':
        return 'No Tags';
      case 'tag':
        return filter.key;
      case 'selected':
        return `${String(filter.tags.length)} tag${filter.tags.length !== 1 ? 's' : ''} selected`;
    }
  };

  const filterDisplayText = getFilterDisplayText();

  // Check if all groups are empty
  const allGroupsEmpty = filteredGroups.length === 0 && !isFiltering;

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
        <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-content-primary">{viewMeta.label}</h1>
          </div>
          <p className="text-sm text-content-secondary mt-1">Loading...</p>
        </header>
        <main className="flex-1 min-h-0 overflow-hidden" />
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-content-primary">{viewMeta.label}</h1>
            {totalCount > 0 && (
              <span
                className="px-2 py-0.5 text-sm bg-gray-100 dark:bg-gray-800 text-content-secondary rounded-full"
                aria-label={`${String(totalCount)} task${totalCount !== 1 ? 's' : ''}`}
              >
                {totalCount}
              </span>
            )}
          </div>

          {/* View Toggle and Manage Button */}
          <div className="flex items-center gap-1">
            {/* View Mode Toggle */}
            <div
              className="flex items-center rounded-md border border-surface-tertiary"
              role="group"
              aria-label="View mode"
            >
              <Tooltip content="List view">
                <Button
                  variant={viewMode === 'list' ? 'primary' : 'ghost'}
                  size="sm"
                  className="h-7 w-7 p-0 rounded-r-none"
                  onClick={() => setViewMode('list')}
                  aria-pressed={viewMode === 'list'}
                  data-testid={`${testId}-view-list`}
                >
                  <Icon icon={List} size="sm" />
                </Button>
              </Tooltip>
              <Tooltip content="Cloud view">
                <Button
                  variant={viewMode === 'cloud' ? 'primary' : 'ghost'}
                  size="sm"
                  className="h-7 w-7 p-0 rounded-l-none border-l border-surface-tertiary"
                  onClick={() => setViewMode('cloud')}
                  aria-pressed={viewMode === 'cloud'}
                  data-testid={`${testId}-view-cloud`}
                >
                  <Icon icon={Cloud} size="sm" />
                </Button>
              </Tooltip>
            </div>

            {/* Manage Tags Button */}
            <Tooltip content="Manage tags">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 ml-1"
                onClick={() => setIsManagementModalOpen(true)}
                aria-label="Manage tags"
                data-testid={`${testId}-manage-tags`}
              >
                <Icon icon={Settings2} size="sm" />
              </Button>
            </Tooltip>
          </div>
        </div>
        <p className="text-sm text-content-secondary mt-1">
          {totalCount > 0
            ? `${String(totalCount)} task${totalCount !== 1 ? 's' : ''} across ${String(tagCount)} tag${tagCount !== 1 ? 's' : ''}`
            : 'Tasks organized by tags'}
        </p>

        {/* Tag Selection Bar */}
        <div className="mt-3">
          <TagSelectionBar
            tags={allTags}
            selectedTags={selectedTags}
            isTagSelected={isTagSelected}
            onToggle={toggleTagInFilter}
            onClear={handleClearFilter}
            untaggedCount={untaggedCount}
            data-testid={`${testId}-selection-bar`}
          />
        </div>

        {/* Active filter indicator (for single tag or untagged filter) */}
        {filter.type !== 'all' && filter.type !== 'selected' && filterDisplayText && (
          <div className="flex items-center gap-2 mt-2" data-testid={`${testId}-filter-indicator`}>
            <span className="text-sm text-content-secondary flex items-center gap-1">
              <Icon icon={Filter} size="sm" className="text-content-muted" />
              Filtered to:
            </span>
            <span className="px-2 py-0.5 text-sm bg-accent/10 text-accent rounded-md font-medium">
              {filterDisplayText}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilter}
              aria-label="Clear filter"
              data-testid={`${testId}-clear-filter`}
            >
              <Icon icon={X} size="sm" />
              Clear
            </Button>
          </div>
        )}
      </header>

      {/* Task list */}
      <main className="flex-1 min-h-0 overflow-y-auto">
        {isFiltering ? (
          // Filtered view: flat list of tasks matching all selected tags
          filteredTasks.length > 0 ? (
            <div
              role="list"
              className="divide-y divide-border"
              data-testid={`${testId}-filtered-tasks`}
            >
              {filteredTasks.map((task) => (
                <div key={task.id} role="listitem">
                  <TaskItem
                    task={task}
                    isSelected={selectedTaskId === task.id}
                    tabIndex={selectedTaskId === task.id ? 0 : -1}
                    id={`${baseId}-task-${task.id}`}
                    onToggleComplete={handleToggleComplete}
                    onClick={handleTaskClick}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              variant="tags"
              title="No matching tasks"
              description="No tasks match all selected tags. Try selecting fewer tags."
              aria-label="No matching tasks"
              data-testid={`${testId}-empty-filtered`}
            />
          )
        ) : allGroupsEmpty ? (
          <EmptyState
            variant="tags"
            aria-label="Tags view empty state"
            data-testid={`${testId}-empty`}
          />
        ) : viewMode === 'cloud' ? (
          // Cloud view: tag cloud visualization
          <TagCloud
            tags={tagCloudItems}
            onTagClick={toggleTagInFilter}
            onTagAction={(canonical, _action) => {
              const tag = tagCloudItems.find((t) => t.canonical === canonical);
              if (!tag) return;
              // Actions are handled by TagActionMenu in management modal
              // For inline cloud, we just open the management modal
              setIsManagementModalOpen(true);
            }}
            selectedTags={selectedTags}
            data-testid={`${testId}-cloud`}
          />
        ) : (
          // Grouped view: collapsible groups by tag
          <div
            role="region"
            aria-label="Tag groups"
            className="divide-y divide-border"
            data-testid={`${testId}-groups`}
          >
            {filteredGroups.map((group) => {
              const groupExpanded = isExpanded(group.tagKey);
              const isNoTags = group.tagKey === NO_TAGS_KEY;
              const contentId = `${baseId}-content-${group.tagKey}`;

              return (
                <div key={group.tagKey} data-testid={`${testId}-tag-${group.tagKey}`}>
                  {/* Tag Header with Toggle and Filter */}
                  <div
                    className={cn(
                      'sticky top-0 z-10 bg-surface dark:bg-surface-elevated',
                      isNoTags && 'opacity-80'
                    )}
                  >
                    <div className="flex items-center gap-1 px-3 py-2">
                      {/* Toggle Button (Expand/Collapse) */}
                      <button
                        type="button"
                        onClick={() => handleToggleExpand(group.tagKey)}
                        aria-expanded={groupExpanded}
                        aria-controls={contentId}
                        data-testid={`${testId}-toggle-${group.tagKey}`}
                        className={cn(
                          'flex items-center justify-center w-8 h-8 rounded',
                          'hover:bg-surface-secondary dark:hover:bg-surface-secondary',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
                        )}
                        aria-label={
                          groupExpanded
                            ? `Collapse ${group.displayLabel}`
                            : `Expand ${group.displayLabel}`
                        }
                      >
                        <Icon
                          icon={ChevronRight}
                          size="sm"
                          className={cn(
                            'text-content-muted transition-transform duration-150',
                            'motion-reduce:transition-none',
                            groupExpanded && 'rotate-90'
                          )}
                        />
                      </button>

                      {/* Tag Name (Click to filter) */}
                      <button
                        type="button"
                        onClick={() => handleFilterToTag(group.tagKey)}
                        data-testid={`${testId}-filter-${group.tagKey}`}
                        className={cn(
                          'flex-1 flex items-center gap-2 text-left py-1 px-2 rounded',
                          'text-sm font-semibold text-content dark:text-content',
                          'hover:bg-surface-secondary dark:hover:bg-surface-secondary',
                          'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
                        )}
                        aria-label={`Filter to ${group.displayLabel}`}
                      >
                        <span className="truncate">{group.displayLabel}</span>
                        {/* Task Count Badge */}
                        <span
                          className="text-xs text-content-muted tabular-nums bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded-full"
                          data-testid={`${testId}-count-${group.tagKey}`}
                        >
                          {group.totalCount}
                        </span>
                      </button>

                      {/* Tag Action Menu (only for real tags, not "No Tags") */}
                      {!isNoTags && (
                        <TagActionMenu
                          tagName={group.displayLabel}
                          canonical={group.tagKey}
                          taskCount={group.totalCount}
                          size="sm"
                          data-testid={`${testId}-action-${group.tagKey}`}
                        />
                      )}
                    </div>
                  </div>

                  {/* Task List (Collapsible) */}
                  {groupExpanded && (
                    <div id={contentId} data-testid={`${testId}-tasks-${group.tagKey}`}>
                      {group.tasks.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-content-muted">
                          No tasks with this tag
                        </div>
                      ) : (
                        <div role="list" className="divide-y divide-border">
                          {group.tasks.map((task) => (
                            <div key={task.id} role="listitem">
                              <TaskItem
                                task={task}
                                isSelected={selectedTaskId === task.id}
                                tabIndex={selectedTaskId === task.id ? 0 : -1}
                                id={`${baseId}-task-${task.id}`}
                                onToggleComplete={handleToggleComplete}
                                onClick={handleTaskClick}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Tag Management Modal */}
      <TagManagementModal
        isOpen={isManagementModalOpen}
        onClose={() => setIsManagementModalOpen(false)}
        data-testid={`${testId}-management-modal`}
      />
    </div>
  );
}

TagsView.displayName = 'TagsView';

export default TagsView;
