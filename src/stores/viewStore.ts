// src/stores/viewStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ViewStore,
  ViewState,
  ViewType,
  DateRange,
  ProjectsViewFilter,
  TagsViewFilter,
} from './types';

/**
 * Default projects view filter (show all projects).
 */
const DEFAULT_PROJECTS_VIEW_FILTER: ProjectsViewFilter = { type: 'all' };

/**
 * Default tags view filter (show all tags grouped).
 */
const DEFAULT_TAGS_VIEW_FILTER: TagsViewFilter = { type: 'all' };

/**
 * Default state for the view store.
 */
const DEFAULT_VIEW_STATE: ViewState = {
  currentView: 'inbox',
  searchQuery: '',
  selectedTags: [],
  selectedProject: null,
  dateRange: null,
  projectsViewFilter: DEFAULT_PROJECTS_VIEW_FILTER,
  tagsViewFilter: DEFAULT_TAGS_VIEW_FILTER,
};

/**
 * Debounce delay for search query updates in milliseconds.
 * Exported for testing and configuration purposes.
 */
export const SEARCH_DEBOUNCE_MS = 150;

/**
 * Debounce timeout handle for search query updates.
 */
let searchDebounceTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Pending search query waiting for debounce to complete.
 * Used by flushSearchDebounce to execute pending updates.
 */
let pendingSearchQuery: string | null = null;

/**
 * View store managing current view state, filters, and search.
 *
 * Design decisions:
 * - Search is a filter that operates on top of any view, not a separate view
 * - Tag filters use AND logic - task must have ALL selected tags
 * - Only currentView is persisted to localStorage (filters reset on reload for predictable UX)
 * - Search query is debounced (150ms) to reduce unnecessary re-renders
 */
export const useViewStore = create<ViewStore>()(
  persist(
    (set, get) => ({
      // Initial state
      ...DEFAULT_VIEW_STATE,

      // Switch to a different view
      setView: (view: ViewType): void => {
        const currentView = get().currentView;
        const updates: Partial<ViewState> = { currentView: view };

        // Reset projectsViewFilter when switching away from projects view
        if (currentView === 'projects' && view !== 'projects') {
          updates.projectsViewFilter = DEFAULT_PROJECTS_VIEW_FILTER;
        }
        // Reset tagsViewFilter when switching away from tags view
        if (currentView === 'tags' && view !== 'tags') {
          updates.tagsViewFilter = DEFAULT_TAGS_VIEW_FILTER;
        }

        set(updates);
      },

      // Update search query with debouncing
      setSearchQuery: (query: string): void => {
        // Clear any pending debounce
        if (searchDebounceTimeout) {
          clearTimeout(searchDebounceTimeout);
        }

        // Store the pending query for potential flush
        pendingSearchQuery = query;

        // Debounce the search query update
        searchDebounceTimeout = setTimeout(() => {
          set({ searchQuery: query });
          searchDebounceTimeout = null;
          pendingSearchQuery = null;
        }, SEARCH_DEBOUNCE_MS);
      },

      // Update search query immediately without debounce
      setSearchQueryImmediate: (query: string): void => {
        // Clear any pending debounce
        if (searchDebounceTimeout) {
          clearTimeout(searchDebounceTimeout);
          searchDebounceTimeout = null;
        }
        pendingSearchQuery = null;
        set({ searchQuery: query });
      },

      // Add a tag to the filter (no duplicates)
      addTagFilter: (tag: string): void => {
        const { selectedTags } = get();
        if (!selectedTags.includes(tag)) {
          set({ selectedTags: [...selectedTags, tag] });
        }
      },

      // Remove a tag from the filter
      removeTagFilter: (tag: string): void => {
        const { selectedTags } = get();
        set({ selectedTags: selectedTags.filter((t) => t !== tag) });
      },

      // Clear all tag filters
      clearTagFilters: (): void => {
        set({ selectedTags: [] });
      },

      // Set or clear project filter
      setProjectFilter: (project: string | null): void => {
        set({ selectedProject: project });
      },

      // Set custom date range for upcoming view
      setDateRange: (range: DateRange | null): void => {
        set({ dateRange: range });
      },

      // Set filter for Projects View
      setProjectsViewFilter: (filter: ProjectsViewFilter): void => {
        set({ projectsViewFilter: filter });
      },

      // Clear Projects View filter (reset to 'all')
      clearProjectsViewFilter: (): void => {
        set({ projectsViewFilter: DEFAULT_PROJECTS_VIEW_FILTER });
      },

      // Set filter for Tags View
      setTagsViewFilter: (filter: TagsViewFilter): void => {
        set({ tagsViewFilter: filter });
      },

      // Toggle a tag in the Tags View selected filter
      toggleTagInFilter: (canonicalTag: string): void => {
        const { tagsViewFilter } = get();

        // Get current selected tags (if any)
        const currentTags = tagsViewFilter.type === 'selected' ? tagsViewFilter.tags : [];

        // Toggle the tag
        const tagIndex = currentTags.indexOf(canonicalTag);
        let newTags: string[];

        if (tagIndex >= 0) {
          // Remove the tag
          newTags = currentTags.filter((t) => t !== canonicalTag);
        } else {
          // Add the tag
          newTags = [...currentTags, canonicalTag];
        }

        // Update filter state
        if (newTags.length === 0) {
          // No tags selected - return to 'all' (grouped) view
          set({ tagsViewFilter: DEFAULT_TAGS_VIEW_FILTER });
        } else {
          set({ tagsViewFilter: { type: 'selected', tags: newTags } });
        }
      },

      // Clear Tags View filter (reset to 'all')
      clearTagsViewFilter: (): void => {
        set({ tagsViewFilter: DEFAULT_TAGS_VIEW_FILTER });
      },

      // Clear all filters but preserve current view
      clearAllFilters: (): void => {
        set({
          searchQuery: '',
          selectedTags: [],
          selectedProject: null,
          dateRange: null,
          projectsViewFilter: DEFAULT_PROJECTS_VIEW_FILTER,
          tagsViewFilter: DEFAULT_TAGS_VIEW_FILTER,
        });
      },

      // Reset to default state
      resetView: (): void => {
        set(DEFAULT_VIEW_STATE);
      },
    }),
    {
      name: 'taskflow-view-state',
      // Only persist currentView - filters reset on reload for predictable UX
      partialize: (state) => ({ currentView: state.currentView }),
    }
  )
);

/**
 * Get current view state (for use in selectors).
 * Returns a snapshot of the current view state.
 */
export function getViewState(): ViewState {
  const state = useViewStore.getState();
  return {
    currentView: state.currentView,
    searchQuery: state.searchQuery,
    selectedTags: state.selectedTags,
    selectedProject: state.selectedProject,
    dateRange: state.dateRange,
    projectsViewFilter: state.projectsViewFilter,
    tagsViewFilter: state.tagsViewFilter,
  };
}

/**
 * Clear search debounce timeout (for testing cleanup).
 */
export function clearSearchDebounce(): void {
  if (searchDebounceTimeout) {
    clearTimeout(searchDebounceTimeout);
    searchDebounceTimeout = null;
  }
}

/**
 * Flush pending search debounce immediately (for testing).
 * Executes the pending search query update if one exists.
 */
export function flushSearchDebounce(): void {
  if (searchDebounceTimeout) {
    clearTimeout(searchDebounceTimeout);
    searchDebounceTimeout = null;
  }
  // Execute pending query if one exists
  if (pendingSearchQuery !== null) {
    useViewStore.setState({ searchQuery: pendingSearchQuery });
    pendingSearchQuery = null;
  }
}
