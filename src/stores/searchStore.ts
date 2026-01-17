// src/stores/searchStore.ts

import { create } from 'zustand';
import { useTaskStore } from './taskStore';
import { searchTasks, tokenizeQuery, type SearchResult } from '@/lib/utils/search';

/**
 * Maximum number of recent searches to store.
 */
const MAX_RECENT_SEARCHES = 10;

/**
 * LocalStorage key for search history.
 */
const SEARCH_HISTORY_KEY = 'taskflow-search-history';

/**
 * Loads search history from localStorage with SSR safety.
 *
 * @returns Array of recent search queries
 */
function loadHistory(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    // Validate and limit entries
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    // JSON parse error or localStorage disabled
    return [];
  }
}

/**
 * Saves search history to localStorage with SSR safety.
 *
 * @param history - Array of search queries to save
 */
function saveHistory(history: string[]): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history.slice(0, MAX_RECENT_SEARCHES)));
  } catch {
    // Quota exceeded or localStorage disabled - ignore
  }
}

/**
 * Search store state shape.
 */
export interface SearchState {
  /** Current search query (user input) */
  query: string;
  /** Debounced query used for actual searching */
  debouncedQuery: string;
  /** Current search results */
  results: SearchResult[];
  /** Total number of matching tasks (before limit) */
  totalMatches: number;
  /** Whether search is currently executing */
  isSearching: boolean;
  /** Recent search queries (persisted to localStorage) */
  recentSearches: string[];
}

/**
 * Search store actions.
 */
export interface SearchActions {
  /** Update the search query (triggers debounced search) */
  setQuery: (query: string) => void;
  /** Execute search immediately with given query */
  executeSearch: (query: string) => void;
  /** Add a query to search history */
  addToHistory: (query: string) => void;
  /** Remove a query from search history */
  removeFromHistory: (query: string) => void;
  /** Clear all search history */
  clearHistory: () => void;
  /** Clear search results and query */
  clearSearch: () => void;
}

/**
 * Combined search store type.
 */
export type SearchStore = SearchState & SearchActions;

/**
 * Initial state for the search store.
 */
const initialState: SearchState = {
  query: '',
  debouncedQuery: '',
  results: [],
  totalMatches: 0,
  isSearching: false,
  recentSearches: loadHistory(),
};

/**
 * Search store for managing search state.
 *
 * Design decisions:
 * - Separate query and debouncedQuery to track user input vs search execution
 * - Results stored here rather than derived to support async operations
 * - History persisted to localStorage with SSR guards
 * - Search executes against current taskStore state
 */
export const useSearchStore = create<SearchStore>((set, get) => ({
  ...initialState,

  setQuery: (query: string): void => {
    set({ query });
  },

  executeSearch: (query: string): void => {
    const tokens = tokenizeQuery(query);

    // Empty query clears results
    if (tokens.length === 0) {
      set({
        debouncedQuery: query,
        results: [],
        totalMatches: 0,
        isSearching: false,
      });
      return;
    }

    set({ isSearching: true, debouncedQuery: query });

    // Get current tasks from task store
    const { tasks } = useTaskStore.getState();
    const taskList = Object.values(tasks);

    // Execute search
    const { results, totalMatches } = searchTasks(taskList, query);

    set({
      results,
      totalMatches,
      isSearching: false,
    });
  },

  addToHistory: (query: string): void => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const { recentSearches } = get();

    // Remove duplicate if exists (case-insensitive)
    const filtered = recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());

    // Add to front and limit
    const newHistory = [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);

    set({ recentSearches: newHistory });
    saveHistory(newHistory);
  },

  removeFromHistory: (query: string): void => {
    const { recentSearches } = get();
    const newHistory = recentSearches.filter((s) => s.toLowerCase() !== query.toLowerCase());

    set({ recentSearches: newHistory });
    saveHistory(newHistory);
  },

  clearHistory: (): void => {
    set({ recentSearches: [] });
    saveHistory([]);
  },

  clearSearch: (): void => {
    set({
      query: '',
      debouncedQuery: '',
      results: [],
      totalMatches: 0,
      isSearching: false,
    });
  },
}));

/**
 * Selector to check if search has active results.
 */
export const selectHasResults = (state: SearchStore): boolean => state.results.length > 0;

/**
 * Selector to check if search is active (has query).
 */
export const selectIsSearchActive = (state: SearchStore): boolean => state.query.trim().length > 0;
