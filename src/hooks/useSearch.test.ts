// src/hooks/useSearch.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSearch, useSearchTokens, useIsSearchActive } from './useSearch';
import { useSearchStore } from '@/stores/searchStore';
import { useTaskStore } from '@/stores/taskStore';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Create mock task
function createMockTask(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task-1',
    title: 'Test Task',
    description: null,
    status: 'inbox' as const,
    priority: 'p4' as const,
    dueDate: null,
    dueTime: null,
    tags: [] as readonly string[],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Reset stores
function resetStores() {
  useSearchStore.setState({
    query: '',
    debouncedQuery: '',
    results: [],
    totalMatches: 0,
    isSearching: false,
    recentSearches: [],
  });
  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('useSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetStores();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('initial state', () => {
    it('should return initial state values', () => {
      const { result } = renderHook(() => useSearch());

      expect(result.current.query).toBe('');
      expect(result.current.debouncedQuery).toBe('');
      expect(result.current.results).toEqual([]);
      expect(result.current.totalMatches).toBe(0);
      expect(result.current.isSearching).toBe(false);
      expect(result.current.recentSearches).toEqual([]);
      expect(result.current.tokens).toEqual([]);
    });
  });

  describe('setQuery with debounce', () => {
    it('should update query immediately', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.setQuery('test');
      });

      expect(result.current.query).toBe('test');
    });

    it('should debounce search execution', () => {
      // Set up tasks
      useTaskStore.setState({
        tasks: { '1': createMockTask({ id: '1', title: 'Test task' }) },
        taskIds: ['1'],
        isLoading: false,
        isHydrated: true,
        hydrateError: null,
      });

      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.setQuery('Test');
      });

      // Results should not be updated yet (debounce hasn't fired)
      expect(result.current.results).toEqual([]);

      // Advance timers past debounce delay (200ms)
      act(() => {
        vi.advanceTimersByTime(250);
      });

      // Now results should be updated
      expect(result.current.results.length).toBeGreaterThan(0);
    });

    it('should cancel previous debounce on new query', () => {
      useTaskStore.setState({
        tasks: {
          '1': createMockTask({ id: '1', title: 'First' }),
          '2': createMockTask({ id: '2', title: 'Second' }),
        },
        taskIds: ['1', '2'],
        isLoading: false,
        isHydrated: true,
        hydrateError: null,
      });

      const { result } = renderHook(() => useSearch());

      // First query
      act(() => {
        result.current.setQuery('First');
      });

      // Advance partially
      act(() => {
        vi.advanceTimersByTime(100);
      });

      // Second query before debounce completes
      act(() => {
        result.current.setQuery('Second');
      });

      // Advance past original debounce time
      act(() => {
        vi.advanceTimersByTime(250);
      });

      // Should search for "Second", not "First"
      expect(result.current.debouncedQuery).toBe('Second');
    });
  });

  describe('tokens', () => {
    it('should compute tokens from debounced query', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        useSearchStore.getState().executeSearch('hello world');
      });

      expect(result.current.tokens).toEqual(['hello', 'world']);
    });

    it('should return empty tokens for empty query', () => {
      const { result } = renderHook(() => useSearch());

      expect(result.current.tokens).toEqual([]);
    });
  });

  describe('selectRecentSearch', () => {
    it('should set query and add to history', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.selectRecentSearch('previous search');
      });

      expect(result.current.query).toBe('previous search');
      expect(result.current.recentSearches).toContain('previous search');
    });
  });

  describe('history management', () => {
    it('should add to history', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.addToHistory('test query');
      });

      expect(result.current.recentSearches).toContain('test query');
    });

    it('should remove from history', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.addToHistory('test');
        result.current.removeFromHistory('test');
      });

      expect(result.current.recentSearches).not.toContain('test');
    });

    it('should clear history', () => {
      const { result } = renderHook(() => useSearch());

      act(() => {
        result.current.addToHistory('one');
        result.current.addToHistory('two');
        result.current.clearHistory();
      });

      expect(result.current.recentSearches).toEqual([]);
    });
  });

  describe('clearSearch', () => {
    it('should clear all search state', () => {
      const { result } = renderHook(() => useSearch());

      // Set up some state
      act(() => {
        result.current.setQuery('test');
        useSearchStore.getState().executeSearch('test');
      });

      // Clear
      act(() => {
        result.current.clearSearch();
      });

      expect(result.current.query).toBe('');
      expect(result.current.debouncedQuery).toBe('');
      expect(result.current.results).toEqual([]);
    });
  });

  describe('cleanup on unmount', () => {
    it('should cancel pending debounce on unmount', () => {
      useTaskStore.setState({
        tasks: { '1': createMockTask({ id: '1', title: 'Test' }) },
        taskIds: ['1'],
        isLoading: false,
        isHydrated: true,
        hydrateError: null,
      });

      const { result, unmount } = renderHook(() => useSearch());

      act(() => {
        result.current.setQuery('Test');
      });

      // Unmount before debounce completes
      unmount();

      // Advance timers - search should not execute
      act(() => {
        vi.advanceTimersByTime(300);
      });

      // Store should still have empty results (no search executed)
      expect(useSearchStore.getState().results).toEqual([]);
    });
  });
});

describe('useSearchTokens', () => {
  beforeEach(() => {
    resetStores();
  });

  it('should return tokens from debounced query', () => {
    act(() => {
      useSearchStore.getState().executeSearch('hello world');
    });

    const { result } = renderHook(() => useSearchTokens());

    expect(result.current).toEqual(['hello', 'world']);
  });

  it('should return empty array for no query', () => {
    const { result } = renderHook(() => useSearchTokens());

    expect(result.current).toEqual([]);
  });
});

describe('useIsSearchActive', () => {
  beforeEach(() => {
    resetStores();
  });

  it('should return false when no query', () => {
    const { result } = renderHook(() => useIsSearchActive());

    expect(result.current).toBe(false);
  });

  it('should return true when query has content', () => {
    act(() => {
      useSearchStore.getState().setQuery('test');
    });

    const { result } = renderHook(() => useIsSearchActive());

    expect(result.current).toBe(true);
  });

  it('should return false for whitespace-only query', () => {
    act(() => {
      useSearchStore.getState().setQuery('   ');
    });

    const { result } = renderHook(() => useIsSearchActive());

    expect(result.current).toBe(false);
  });
});
