// src/stores/index.ts

// Task Store and selectors
export { useTaskStore, selectTaskById, selectAllTasks, selectTasksByStatus } from './taskStore';

// View Store
export { useViewStore, getViewState, clearSearchDebounce, flushSearchDebounce } from './viewStore';

// UI Store and selectors
export {
  useUIStore,
  selectSidebarCollapsed,
  selectDetailPanelOpen,
  selectSelectedTaskId,
  selectCurrentSelectionIndex,
  selectIsShortcutsModalOpen,
  selectIsCommandPaletteOpen,
  selectThemePreference,
  selectSystemTheme,
  selectEffectiveTheme,
  selectIsAnyModalOpen,
} from './uiStore';
export type { UIStore } from './uiStore';

// View Selectors
export {
  // Utilities
  toDateString,
  matchesSearch,
  matchesTags,
  matchesProject,
  isOverdue,
  isDueToday,
  isDueInRange,
  // View-specific selectors
  selectInboxTasks,
  selectTodayTasks,
  selectUpcomingTasks,
  selectSomedayTasks,
  selectCompletedTasks,
  selectAllTasks as selectAllNonArchivedTasks,
  selectTasksByProject,
  selectTasksByTags,
  // Grouped selectors
  selectUpcomingTasksGrouped,
  selectTasksGroupedByProject,
  selectTasksGroupedByTag,
  selectAllTagsFromTasks,
  selectAllProjectsFromTasks,
  // Composite selector
  selectFilteredTasks,
} from './selectors';

// Hooks
export { useFilteredTasks, useCurrentView, useViewActions, useActiveFilters } from './hooks';

// Types
export type {
  Task,
  TaskStatus,
  TaskPriority,
  Subtask,
  Note,
  RecurrenceRule,
  StoreCreateTaskInput,
  TaskUpdates,
  TaskState,
  TaskActions,
  TaskStore,
  // View types
  ViewType,
  DateString,
  DateRange,
  ViewState,
  ViewActions,
  ViewStore,
} from './types';
