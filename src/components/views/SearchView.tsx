// src/components/views/SearchView.tsx

import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { useSearch } from '@/hooks/useSearch';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { SearchInput, type SearchInputRef } from './SearchInput';
import { SearchResultItem } from './SearchResultItem';

export interface SearchViewProps {
  /** Additional CSS classes for the container */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * SearchView provides full-text search across tasks.
 *
 * Features:
 * - Search input with recent searches dropdown
 * - Real-time search results with highlighting
 * - Empty state with recent searches as clickable chips
 * - No results state with suggestions
 * - Keyboard navigation (j/k) via existing task list system
 * - Auto-focus input on mount
 *
 * Filtering:
 * - Includes all tasks except archived
 * - Completed tasks shown with visual distinction
 */
export function SearchView({ className, 'data-testid': testId = 'search-view' }: SearchViewProps) {
  const inputRef = useRef<SearchInputRef>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Search state
  const {
    query,
    results,
    totalMatches,
    isSearching,
    recentSearches,
    tokens,
    setQuery,
    addToHistory,
    removeFromHistory,
    selectRecentSearch,
  } = useSearch();

  // UI state for selection
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const setSelectedTaskId = useUIStore((state) => state.setSelectedTaskId);
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // Task actions
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);

  // Local state for keyboard navigation
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Reset selection when results change
  // We need to track results length to avoid calling setState with same values
  const prevResultsLengthRef = useRef(results.length);
  useEffect(() => {
    // Only reset if results actually changed
    if (prevResultsLengthRef.current !== results.length) {
      prevResultsLengthRef.current = results.length;
      // Use a microtask to avoid synchronous setState in effect
      queueMicrotask(() => {
        setSelectedIndex(-1);
        setSelectedTaskId(null);
      });
    }
  }, [results.length, setSelectedTaskId]);

  // Handle search submission (adds to history)
  const handleSearchSubmit = useCallback(
    (value: string) => {
      if (value.trim()) {
        addToHistory(value);
      }
    },
    [addToHistory]
  );

  // Handle task selection change
  const handleTaskSelect = useCallback(
    (taskId: string | null) => {
      setSelectedTaskId(taskId);
      if (taskId) {
        const idx = results.findIndex((r) => r.task.id === taskId);
        setSelectedIndex(idx);
      }
    },
    [results, setSelectedTaskId]
  );

  // Handle task click to open detail panel
  const handleTaskClick = useCallback(
    (taskId: string) => {
      openDetailPanel(taskId);
    },
    [openDetailPanel]
  );

  // Handle task completion toggle
  const handleTaskComplete = useCallback(
    (taskId: string, completed: boolean) => {
      if (completed) {
        void completeTask(taskId);
      } else {
        void uncompleteTask(taskId);
      }
    },
    [completeTask, uncompleteTask]
  );

  // Handle keyboard navigation in results
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if not in input field
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      if (results.length === 0) return;

      let newIndex = selectedIndex;

      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          newIndex = selectedIndex < results.length - 1 ? selectedIndex + 1 : selectedIndex;
          break;
        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          newIndex = selectedIndex > 0 ? selectedIndex - 1 : 0;
          break;
        case 'Enter':
          if (selectedIndex >= 0 && results[selectedIndex]) {
            e.preventDefault();
            handleTaskClick(results[selectedIndex].task.id);
          }
          break;
        default:
          return;
      }

      if (newIndex !== selectedIndex) {
        setSelectedIndex(newIndex);
        const task = results[newIndex]?.task;
        if (task) {
          setSelectedTaskId(task.id);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [results, selectedIndex, handleTaskClick, setSelectedTaskId]);

  // Determine current state
  const hasQuery = query.trim().length > 0;
  const hasResults = results.length > 0;
  const showEmptyState = !hasQuery && recentSearches.length > 0;
  const showNoResults = hasQuery && !hasResults && !isSearching;

  return (
    <div className={cn('flex flex-col h-full', className)} data-testid={testId}>
      {/* Header with search input */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-2">
          <h1 className="text-xl font-semibold text-content-primary">Search</h1>
          {hasQuery && totalMatches > 0 && (
            <span
              className="px-2 py-0.5 text-sm bg-gray-100 dark:bg-gray-800 text-content-secondary rounded-full"
              aria-label={`${String(totalMatches)} results`}
            >
              {totalMatches > 50 ? `50+ of ${String(totalMatches)}` : String(totalMatches)}
            </span>
          )}
        </div>
        <SearchInput
          ref={inputRef}
          value={query}
          onChange={setQuery}
          onSubmit={handleSearchSubmit}
          recentSearches={recentSearches}
          onRecentSelect={selectRecentSearch}
          onRecentRemove={removeFromHistory}
          placeholder="Search tasks by title, description, or notes..."
          data-testid={`${testId}-input`}
        />
      </header>

      {/* Main content area */}
      <main ref={listRef} className="flex-1 min-h-0 overflow-y-auto">
        {/* Empty state - show recent searches */}
        {showEmptyState && (
          <div className="p-4" data-testid={`${testId}-empty-state`}>
            <p className="text-sm text-content-secondary mb-3">Recent searches</p>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((search) => (
                <button
                  key={search}
                  onClick={() => selectRecentSearch(search)}
                  className={cn(
                    'px-3 py-1.5 text-sm rounded-full',
                    'bg-surface-secondary hover:bg-surface-tertiary',
                    'text-content-primary',
                    'transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
                  )}
                  data-testid={`${testId}-recent-chip-${search}`}
                >
                  {search}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Initial state - no query, no recent searches */}
        {!hasQuery && recentSearches.length === 0 && (
          <div
            className="flex flex-col items-center justify-center h-full p-8 text-center"
            data-testid={`${testId}-initial-state`}
          >
            <Icon icon={Search} size="lg" className="text-content-muted mb-4" aria-hidden="true" />
            <h2 className="text-lg font-medium text-content-primary mb-2">Search your tasks</h2>
            <p className="text-sm text-content-secondary max-w-sm">
              Find tasks by searching their title, description, or notes. Press{' '}
              <kbd className="px-1.5 py-0.5 bg-surface-secondary rounded text-xs">/</kbd> to focus
              search from anywhere.
            </p>
          </div>
        )}

        {/* No results state */}
        {showNoResults && (
          <div
            className="flex flex-col items-center justify-center h-full p-8 text-center"
            data-testid={`${testId}-no-results`}
          >
            <Icon icon={Search} size="lg" className="text-content-muted mb-4" aria-hidden="true" />
            <h2 className="text-lg font-medium text-content-primary mb-2">No results found</h2>
            <p className="text-sm text-content-secondary max-w-sm">
              No tasks match &quot;{query}&quot;. Try different keywords or check your spelling.
            </p>
          </div>
        )}

        {/* Loading state */}
        {isSearching && (
          <div className="p-4 text-center text-content-secondary" data-testid={`${testId}-loading`}>
            Searching...
          </div>
        )}

        {/* Search results */}
        {hasResults && (
          <div
            role="listbox"
            aria-label="Search results"
            className="p-2"
            data-testid={`${testId}-results`}
          >
            {results.map((result, index) => (
              <SearchResultItem
                key={result.task.id}
                result={result}
                tokens={tokens}
                isSelected={selectedTaskId === result.task.id || selectedIndex === index}
                tabIndex={selectedIndex === index ? 0 : -1}
                id={`search-result-${String(index)}`}
                onToggleComplete={handleTaskComplete}
                onClick={handleTaskClick}
                onFocus={() => handleTaskSelect(result.task.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

SearchView.displayName = 'SearchView';

export default SearchView;
