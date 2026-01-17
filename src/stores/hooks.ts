// src/stores/hooks.ts
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from './taskStore';
import { useViewStore } from './viewStore';
import { selectFilteredTasks } from './selectors';
import type { Task, ViewState } from './types';

/**
 * Hook that returns filtered tasks based on the current view state.
 * Combines task data from taskStore with filters from viewStore.
 *
 * Uses useShallow for fine-grained subscriptions to prevent unnecessary re-renders.
 *
 * @returns Array of tasks filtered and sorted according to current view state
 */
export function useFilteredTasks(): Task[] {
  // Subscribe to tasks with shallow comparison
  const tasks = useTaskStore(
    useShallow((state) => state.taskIds.map((id) => state.tasks[id]).filter((t): t is Task => !!t))
  );

  // Subscribe to view state with shallow comparison
  const viewState = useViewStore(
    useShallow(
      (state): ViewState => ({
        currentView: state.currentView,
        searchQuery: state.searchQuery,
        selectedTags: state.selectedTags,
        selectedProject: state.selectedProject,
        dateRange: state.dateRange,
        projectsViewFilter: state.projectsViewFilter,
        tagsViewFilter: state.tagsViewFilter,
      })
    )
  );

  // Memoize the filtered result
  return useMemo(() => selectFilteredTasks(tasks, viewState), [tasks, viewState]);
}

/**
 * Hook that returns the current view type.
 * Convenience hook for components that only need the view type.
 */
export function useCurrentView() {
  return useViewStore((state) => state.currentView);
}

/**
 * Hook that returns view actions.
 * Convenience hook for components that need to change views/filters.
 */
export function useViewActions() {
  return useViewStore(
    useShallow((state) => ({
      setView: state.setView,
      setSearchQuery: state.setSearchQuery,
      addTagFilter: state.addTagFilter,
      removeTagFilter: state.removeTagFilter,
      clearTagFilters: state.clearTagFilters,
      setProjectFilter: state.setProjectFilter,
      setDateRange: state.setDateRange,
      clearAllFilters: state.clearAllFilters,
      resetView: state.resetView,
    }))
  );
}

/**
 * Hook that returns active filters.
 * Returns null values/empty arrays for inactive filters.
 */
export function useActiveFilters() {
  return useViewStore(
    useShallow((state) => ({
      searchQuery: state.searchQuery,
      selectedTags: state.selectedTags,
      selectedProject: state.selectedProject,
      dateRange: state.dateRange,
      hasActiveFilters:
        state.searchQuery !== '' ||
        state.selectedTags.length > 0 ||
        state.selectedProject !== null ||
        state.dateRange !== null,
    }))
  );
}
