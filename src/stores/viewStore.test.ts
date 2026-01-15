// src/stores/viewStore.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act } from '@testing-library/react';
import {
  useViewStore,
  clearSearchDebounce,
  flushSearchDebounce,
  SEARCH_DEBOUNCE_MS,
} from './viewStore';
import type { ViewType, DateRange } from './types';

// Reset store state to initial values
function resetStore() {
  useViewStore.setState({
    currentView: 'inbox',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
  });
}

describe('viewStore', () => {
  beforeEach(() => {
    resetStore();
    vi.useFakeTimers();
  });

  afterEach(() => {
    clearSearchDebounce();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // ==========================================================================
  // Initial State Tests
  // ==========================================================================
  describe('initial state', () => {
    it('should have inbox as default view', () => {
      const state = useViewStore.getState();
      expect(state.currentView).toBe('inbox');
    });

    it('should have empty search query', () => {
      const state = useViewStore.getState();
      expect(state.searchQuery).toBe('');
    });

    it('should have empty selected tags', () => {
      const state = useViewStore.getState();
      expect(state.selectedTags).toEqual([]);
    });

    it('should have null selected project', () => {
      const state = useViewStore.getState();
      expect(state.selectedProject).toBeNull();
    });

    it('should have null date range', () => {
      const state = useViewStore.getState();
      expect(state.dateRange).toBeNull();
    });
  });

  // ==========================================================================
  // setView Tests
  // ==========================================================================
  describe('setView', () => {
    it('should change current view', () => {
      act(() => {
        useViewStore.getState().setView('today');
      });

      expect(useViewStore.getState().currentView).toBe('today');
    });

    it('should accept all valid view types', () => {
      const views: ViewType[] = [
        'inbox',
        'today',
        'upcoming',
        'someday',
        'projects',
        'tags',
        'all',
        'completed',
      ];

      for (const view of views) {
        act(() => {
          useViewStore.getState().setView(view);
        });
        expect(useViewStore.getState().currentView).toBe(view);
      }
    });

    it('should not affect other state', () => {
      // Set up some state
      act(() => {
        useViewStore.setState({
          searchQuery: 'test',
          selectedTags: ['work'],
          selectedProject: 'backend',
        });
      });

      // Change view
      act(() => {
        useViewStore.getState().setView('completed');
      });

      // Other state should be preserved
      const state = useViewStore.getState();
      expect(state.searchQuery).toBe('test');
      expect(state.selectedTags).toEqual(['work']);
      expect(state.selectedProject).toBe('backend');
    });
  });

  // ==========================================================================
  // setSearchQuery Tests
  // ==========================================================================
  describe('setSearchQuery', () => {
    it('should update search query after debounce', () => {
      act(() => {
        useViewStore.getState().setSearchQuery('test query');
      });

      // Before debounce completes
      expect(useViewStore.getState().searchQuery).toBe('');

      // After debounce (SEARCH_DEBOUNCE_MS)
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
      });

      expect(useViewStore.getState().searchQuery).toBe('test query');
    });

    it('setSearchQuery debounces rapid updates', () => {
      // Rapid updates
      act(() => {
        useViewStore.getState().setSearchQuery('a');
        useViewStore.getState().setSearchQuery('ab');
        useViewStore.getState().setSearchQuery('abc');
      });

      // After debounce - only the last value should be set
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
      });

      expect(useViewStore.getState().searchQuery).toBe('abc');
    });

    it('should handle empty string', () => {
      // First set a value
      act(() => {
        useViewStore.getState().setSearchQuery('test');
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
      });

      expect(useViewStore.getState().searchQuery).toBe('test');

      // Then clear it
      act(() => {
        useViewStore.getState().setSearchQuery('');
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
      });

      expect(useViewStore.getState().searchQuery).toBe('');
    });

    it('should use SEARCH_DEBOUNCE_MS constant for debounce timing', () => {
      expect(SEARCH_DEBOUNCE_MS).toBe(150);

      act(() => {
        useViewStore.getState().setSearchQuery('test');
      });

      // Just before debounce completes
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
      });
      expect(useViewStore.getState().searchQuery).toBe('');

      // At exactly debounce time
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(useViewStore.getState().searchQuery).toBe('test');
    });
  });

  // ==========================================================================
  // setSearchQueryImmediate Tests
  // ==========================================================================
  describe('setSearchQueryImmediate', () => {
    it('should update search query immediately without debounce', () => {
      act(() => {
        useViewStore.getState().setSearchQueryImmediate('immediate query');
      });

      // Should be updated immediately without waiting for debounce
      expect(useViewStore.getState().searchQuery).toBe('immediate query');
    });

    it('should cancel pending debounced updates', () => {
      // Start a debounced update
      act(() => {
        useViewStore.getState().setSearchQuery('debounced');
      });

      // Before debounce completes, set immediate value
      act(() => {
        useViewStore.getState().setSearchQueryImmediate('immediate');
      });

      // Immediate value should be set
      expect(useViewStore.getState().searchQuery).toBe('immediate');

      // After debounce time, the debounced value should NOT have been applied
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
      });

      expect(useViewStore.getState().searchQuery).toBe('immediate');
    });

    it('should handle empty string', () => {
      act(() => {
        useViewStore.getState().setSearchQueryImmediate('test');
      });
      expect(useViewStore.getState().searchQuery).toBe('test');

      act(() => {
        useViewStore.getState().setSearchQueryImmediate('');
      });
      expect(useViewStore.getState().searchQuery).toBe('');
    });
  });

  // ==========================================================================
  // flushSearchDebounce Tests
  // ==========================================================================
  describe('flushSearchDebounce', () => {
    it('should execute pending search query immediately', () => {
      act(() => {
        useViewStore.getState().setSearchQuery('pending query');
      });

      // Before flush, query should not be applied
      expect(useViewStore.getState().searchQuery).toBe('');

      // Flush the pending update
      act(() => {
        flushSearchDebounce();
      });

      // Now it should be applied
      expect(useViewStore.getState().searchQuery).toBe('pending query');
    });

    it('should do nothing if no pending query', () => {
      const currentQuery = useViewStore.getState().searchQuery;

      act(() => {
        flushSearchDebounce();
      });

      expect(useViewStore.getState().searchQuery).toBe(currentQuery);
    });

    it('should clear the debounce timeout', () => {
      act(() => {
        useViewStore.getState().setSearchQuery('test');
      });

      act(() => {
        flushSearchDebounce();
      });

      // After flush and additional time, no double-application should occur
      act(() => {
        vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 2);
      });

      expect(useViewStore.getState().searchQuery).toBe('test');
    });
  });

  // ==========================================================================
  // Tag Filter Tests
  // ==========================================================================
  describe('addTagFilter', () => {
    it('should add tag to selected tags', () => {
      act(() => {
        useViewStore.getState().addTagFilter('work');
      });

      expect(useViewStore.getState().selectedTags).toEqual(['work']);
    });

    it('should add multiple tags', () => {
      act(() => {
        useViewStore.getState().addTagFilter('work');
        useViewStore.getState().addTagFilter('urgent');
      });

      expect(useViewStore.getState().selectedTags).toEqual(['work', 'urgent']);
    });

    it('should not add duplicate tags', () => {
      act(() => {
        useViewStore.getState().addTagFilter('work');
        useViewStore.getState().addTagFilter('work');
      });

      expect(useViewStore.getState().selectedTags).toEqual(['work']);
    });
  });

  describe('removeTagFilter', () => {
    it('should remove tag from selected tags', () => {
      act(() => {
        useViewStore.setState({ selectedTags: ['work', 'urgent'] });
        useViewStore.getState().removeTagFilter('work');
      });

      expect(useViewStore.getState().selectedTags).toEqual(['urgent']);
    });

    it('should handle removing non-existent tag', () => {
      act(() => {
        useViewStore.setState({ selectedTags: ['work'] });
        useViewStore.getState().removeTagFilter('urgent');
      });

      expect(useViewStore.getState().selectedTags).toEqual(['work']);
    });

    it('should handle removing from empty tags', () => {
      act(() => {
        useViewStore.getState().removeTagFilter('work');
      });

      expect(useViewStore.getState().selectedTags).toEqual([]);
    });
  });

  describe('clearTagFilters', () => {
    it('should clear all tag filters', () => {
      act(() => {
        useViewStore.setState({ selectedTags: ['work', 'urgent', 'meeting'] });
        useViewStore.getState().clearTagFilters();
      });

      expect(useViewStore.getState().selectedTags).toEqual([]);
    });

    it('should handle already empty tags', () => {
      act(() => {
        useViewStore.getState().clearTagFilters();
      });

      expect(useViewStore.getState().selectedTags).toEqual([]);
    });
  });

  // ==========================================================================
  // Project Filter Tests
  // ==========================================================================
  describe('setProjectFilter', () => {
    it('should set project filter', () => {
      act(() => {
        useViewStore.getState().setProjectFilter('backend');
      });

      expect(useViewStore.getState().selectedProject).toBe('backend');
    });

    it('should clear project filter when set to null', () => {
      act(() => {
        useViewStore.setState({ selectedProject: 'backend' });
        useViewStore.getState().setProjectFilter(null);
      });

      expect(useViewStore.getState().selectedProject).toBeNull();
    });

    it('should replace existing project filter', () => {
      act(() => {
        useViewStore.setState({ selectedProject: 'backend' });
        useViewStore.getState().setProjectFilter('frontend');
      });

      expect(useViewStore.getState().selectedProject).toBe('frontend');
    });
  });

  // ==========================================================================
  // Date Range Tests
  // ==========================================================================
  describe('setDateRange', () => {
    it('should set date range', () => {
      const range: DateRange = {
        start: new Date('2025-01-01'),
        end: new Date('2025-01-14'),
      };

      act(() => {
        useViewStore.getState().setDateRange(range);
      });

      expect(useViewStore.getState().dateRange).toEqual(range);
    });

    it('dateRange persists for upcoming view customization', () => {
      const range: DateRange = {
        start: new Date('2025-01-01'),
        end: new Date('2025-01-14'),
      };

      act(() => {
        useViewStore.getState().setDateRange(range);
        useViewStore.getState().setView('upcoming');
      });

      // Date range should persist when view changes
      expect(useViewStore.getState().dateRange).toEqual(range);
      expect(useViewStore.getState().currentView).toBe('upcoming');
    });

    it('should clear date range when set to null', () => {
      const range: DateRange = {
        start: new Date('2025-01-01'),
        end: new Date('2025-01-14'),
      };

      act(() => {
        useViewStore.setState({ dateRange: range });
        useViewStore.getState().setDateRange(null);
      });

      expect(useViewStore.getState().dateRange).toBeNull();
    });
  });

  // ==========================================================================
  // clearAllFilters Tests
  // ==========================================================================
  describe('clearAllFilters', () => {
    it('should clear all filters but preserve view', () => {
      act(() => {
        useViewStore.setState({
          currentView: 'completed',
          searchQuery: 'test',
          selectedTags: ['work', 'urgent'],
          selectedProject: 'backend',
          dateRange: { start: new Date(), end: new Date() },
        });
        vi.advanceTimersByTime(150); // Flush any search debounce
        useViewStore.getState().clearAllFilters();
      });

      const state = useViewStore.getState();
      expect(state.currentView).toBe('completed'); // Preserved
      expect(state.searchQuery).toBe('');
      expect(state.selectedTags).toEqual([]);
      expect(state.selectedProject).toBeNull();
      expect(state.dateRange).toBeNull();
    });

    it('should handle already clear filters', () => {
      act(() => {
        useViewStore.getState().clearAllFilters();
      });

      const state = useViewStore.getState();
      expect(state.searchQuery).toBe('');
      expect(state.selectedTags).toEqual([]);
      expect(state.selectedProject).toBeNull();
      expect(state.dateRange).toBeNull();
    });
  });

  // ==========================================================================
  // resetView Tests
  // ==========================================================================
  describe('resetView', () => {
    it('should reset to default state', () => {
      act(() => {
        useViewStore.setState({
          currentView: 'completed',
          searchQuery: 'test',
          selectedTags: ['work', 'urgent'],
          selectedProject: 'backend',
          dateRange: { start: new Date(), end: new Date() },
        });
        vi.advanceTimersByTime(150); // Flush any search debounce
        useViewStore.getState().resetView();
      });

      const state = useViewStore.getState();
      expect(state.currentView).toBe('inbox');
      expect(state.searchQuery).toBe('');
      expect(state.selectedTags).toEqual([]);
      expect(state.selectedProject).toBeNull();
      expect(state.dateRange).toBeNull();
    });

    it('should work when already at default state', () => {
      act(() => {
        useViewStore.getState().resetView();
      });

      const state = useViewStore.getState();
      expect(state.currentView).toBe('inbox');
    });
  });

  // ==========================================================================
  // State Persistence Tests
  // ==========================================================================
  describe('persistence', () => {
    it('should only persist currentView to localStorage', () => {
      // Set up state with view and filters
      act(() => {
        useViewStore.setState({
          currentView: 'completed',
          searchQuery: 'test',
          selectedTags: ['work'],
          selectedProject: 'backend',
        });
      });

      // The persist middleware should only save currentView
      // We can verify this by checking what would be serialized
      const stored = localStorage.getItem('taskflow-view-state');
      if (stored) {
        const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
        expect(parsed.state).toHaveProperty('currentView');
        // Filters should not be in persisted state
        expect(parsed.state.searchQuery).toBeUndefined();
        expect(parsed.state.selectedTags).toBeUndefined();
        expect(parsed.state.selectedProject).toBeUndefined();
      }
    });
  });

  // ==========================================================================
  // Edge Cases Tests
  // ==========================================================================
  describe('edge cases', () => {
    it('should handle setting same view', () => {
      act(() => {
        useViewStore.getState().setView('inbox');
        useViewStore.getState().setView('inbox');
      });

      expect(useViewStore.getState().currentView).toBe('inbox');
    });

    it('should handle adding empty string tag', () => {
      act(() => {
        useViewStore.getState().addTagFilter('');
      });

      // Empty string is technically allowed but might not be meaningful
      expect(useViewStore.getState().selectedTags).toEqual(['']);
    });

    it('should handle special characters in search query', () => {
      act(() => {
        useViewStore.getState().setSearchQuery('test@#$%');
        vi.advanceTimersByTime(150);
      });

      expect(useViewStore.getState().searchQuery).toBe('test@#$%');
    });

    it('should handle unicode in search query', () => {
      act(() => {
        useViewStore.getState().setSearchQuery('任务 📝');
        vi.advanceTimersByTime(150);
      });

      expect(useViewStore.getState().searchQuery).toBe('任务 📝');
    });
  });
});
