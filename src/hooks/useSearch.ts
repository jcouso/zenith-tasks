// src/hooks/useSearch.ts

import { useEffect, useRef, useCallback } from 'react';
import { useSearchStore, type SearchStore } from '@/stores/searchStore';
import { tokenizeQuery } from '@/lib/utils/search';

/**
 * Debounce delay for search execution in milliseconds.
 */
const SEARCH_DEBOUNCE_MS = 200;

/**
 * Return type for useSearch hook.
 */
export interface UseSearchReturn {
  /** Current search query */
  query: string;
  /** Debounced query (reflects what was actually searched) */
  debouncedQuery: string;
  /** Current search results */
  results: SearchStore['results'];
  /** Total number of matches (before limit) */
  totalMatches: number;
  /** Whether search is currently executing */
  isSearching: boolean;
  /** Recent search queries */
  recentSearches: string[];
  /** Tokenized search terms for highlighting */
  tokens: string[];
  /** Update search query (triggers debounced search) */
  setQuery: (query: string) => void;
  /** Execute search immediately */
  executeSearch: (query: string) => void;
  /** Add query to history */
  addToHistory: (query: string) => void;
  /** Remove query from history */
  removeFromHistory: (query: string) => void;
  /** Clear search history */
  clearHistory: () => void;
  /** Clear search state */
  clearSearch: () => void;
  /** Select a recent search */
  selectRecentSearch: (query: string) => void;
}

/**
 * Hook for managing search functionality with debounced execution.
 *
 * Provides:
 * - Debounced search execution (200ms delay)
 * - Stale query prevention via ref tracking
 * - Tokenized query for highlighting
 * - Search history management
 *
 * @returns Search state and actions
 */
export function useSearch(): UseSearchReturn {
  const query = useSearchStore((state) => state.query);
  const debouncedQuery = useSearchStore((state) => state.debouncedQuery);
  const results = useSearchStore((state) => state.results);
  const totalMatches = useSearchStore((state) => state.totalMatches);
  const isSearching = useSearchStore((state) => state.isSearching);
  const recentSearches = useSearchStore((state) => state.recentSearches);

  const setQuery = useSearchStore((state) => state.setQuery);
  const executeSearch = useSearchStore((state) => state.executeSearch);
  const addToHistory = useSearchStore((state) => state.addToHistory);
  const removeFromHistory = useSearchStore((state) => state.removeFromHistory);
  const clearHistory = useSearchStore((state) => state.clearHistory);
  const clearSearch = useSearchStore((state) => state.clearSearch);

  // Track latest query to prevent stale updates
  const latestQueryRef = useRef(query);

  // Compute tokens from debounced query for highlighting
  const tokens = tokenizeQuery(debouncedQuery);

  // Debounced search execution
  useEffect(() => {
    latestQueryRef.current = query;

    const timer = setTimeout(() => {
      // Only execute if query hasn't changed since timeout started
      if (latestQueryRef.current === query) {
        executeSearch(query);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, executeSearch]);

  // Select a recent search - sets query and adds to history
  const selectRecentSearch = useCallback(
    (selectedQuery: string) => {
      setQuery(selectedQuery);
      addToHistory(selectedQuery);
    },
    [setQuery, addToHistory]
  );

  return {
    query,
    debouncedQuery,
    results,
    totalMatches,
    isSearching,
    recentSearches,
    tokens,
    setQuery,
    executeSearch,
    addToHistory,
    removeFromHistory,
    clearHistory,
    clearSearch,
    selectRecentSearch,
  };
}

/**
 * Hook to get just the search tokens for highlighting.
 * More efficient when only tokens are needed.
 */
export function useSearchTokens(): string[] {
  const debouncedQuery = useSearchStore((state) => state.debouncedQuery);
  return tokenizeQuery(debouncedQuery);
}

/**
 * Hook to check if search is active.
 */
export function useIsSearchActive(): boolean {
  const query = useSearchStore((state) => state.query);
  return query.trim().length > 0;
}
