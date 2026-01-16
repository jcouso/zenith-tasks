// Screen reader announcements
export { useAnnounce, announce } from './useAnnounce';

// Body scroll lock for modals
export { useBodyScrollLock, resetScrollLockState, getLockCount } from './useBodyScrollLock';

// Focus trap for modal dialogs
export { useFocusTrap, type UseFocusTrapOptions } from './useFocusTrap';

// System theme listener
export { useSystemThemeListener } from './useSystemThemeListener';

// Floating position for dropdowns and tooltips
export {
  useFloatingPosition,
  fitsInViewport,
  type UseFloatingPositionOptions,
  type FloatingPosition,
  type FloatingPlacement,
} from './useFloatingPosition';

// Task selectors
export {
  useFilteredTaskList,
  useUpcomingTasks,
  useTasksByProject,
  useTasksByTag,
  useViewCounts,
  useTask,
  useAllTags,
  useAllProjects,
  useOverdueTasks,
  useViewState,
} from './useTaskSelectors';

// Toast notifications
export {
  useToast,
  ToastProvider,
  MAX_TOASTS,
  DEFAULT_DURATIONS,
  DEDUP_WINDOW_MS,
  type Toast,
  type ToastVariant,
  type ToastOptions,
  type ToastContextValue,
  type ToastProviderProps,
} from './useToast';

// Crash reporting
export {
  useCrashReporter,
  type UseCrashReporterReturn,
  type CrashReportMetadata,
} from './useCrashReporter';

// Media query hook
export {
  useMediaQuery,
  useIsMobile,
  useIsTablet,
  useIsDesktop,
  BREAKPOINTS,
} from './useMediaQuery';

// Sidebar mode hook
export { useSidebarMode, useSidebarActions, type UseSidebarModeResult } from './useSidebarMode';

// Task list keyboard navigation
export {
  useTaskListKeyboard,
  type UseTaskListKeyboardOptions,
  type UseTaskListKeyboardResult,
} from './useTaskListKeyboard';

// Global keyboard navigation with selection state
export {
  useKeyboardNavigation,
  type UseKeyboardNavigationOptions,
  type UseKeyboardNavigationResult,
} from './useKeyboardNavigation';

// List keyboard shortcuts (j/k/Enter/Escape)
export {
  useListKeyboardShortcuts,
  type UseListKeyboardShortcutsOptions,
} from './useListKeyboardShortcuts';

// Animated delete for task list animations
export { useAnimatedDelete } from './useAnimatedDelete';

// Reduced motion preference detection
export { usePrefersReducedMotion } from './usePrefersReducedMotion';

// Sortable list drag and drop
export {
  useSortableList,
  arrayMove,
  type UseSortableListOptions,
  type UseSortableListReturn,
  type ReorderParams,
} from './useSortableList';

// Cross-view drag and drop
export {
  useCrossViewDrag,
  type CrossViewDragState,
  type UseCrossViewDragReturn,
} from './useCrossViewDrag';

// Task action shortcuts (d, 1-4, t, s, i, Delete, e)
export { useTaskShortcuts, type UseTaskShortcutsOptions } from './useTaskShortcuts';

// Global shortcuts (?, /, Cmd+K)
export { useGlobalShortcuts } from './useGlobalShortcuts';
