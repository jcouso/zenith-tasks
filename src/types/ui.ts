// src/types/ui.ts

import type { ActiveOverlay } from './keyboard';

/**
 * Sentinel value indicating no selection in the task list.
 * Used for currentSelectionIndex when no task is selected.
 *
 * Using a named constant instead of magic number -1 ensures:
 * - Consistent semantics between setSelectionIndex and clearSelection
 * - Self-documenting code
 * - Single source of truth for "no selection" state
 */
export const NO_SELECTION = -1 as const;

/**
 * Effective theme after resolving user preference and system theme.
 * This is the actual theme applied to the UI.
 */
export type EffectiveTheme = 'light' | 'dark';

/**
 * Theme preference options.
 * - 'light': Force light mode
 * - 'dark': Force dark mode
 * - 'system': Follow system preference
 */
export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * UI state shape for the application.
 * Contains all transient UI state that doesn't belong to task or view stores.
 */
/**
 * Focus refs for elements that commands may need to focus.
 * These are not persisted and are managed by components at runtime.
 */
export interface FocusRefs {
  /** Reference to the new task input element */
  newTaskInput: HTMLElement | null;
  /** Reference to the search input element */
  searchInput: HTMLElement | null;
}

export interface UIState {
  /** Whether the sidebar is collapsed (user preference for desktop/tablet) */
  sidebarCollapsed: boolean;
  /** Whether the mobile sidebar overlay is open */
  mobileSidebarOpen: boolean;
  /** Whether the detail panel is open */
  detailPanelOpen: boolean;
  /** Currently selected task ID (null if none) */
  selectedTaskId: string | null;
  /** Current selection index for keyboard navigation (-1 means no selection) */
  currentSelectionIndex: number;
  /** Whether the keyboard shortcuts modal is open */
  isShortcutsModalOpen: boolean;
  /** Whether the command palette is open */
  isCommandPaletteOpen: boolean;
  /** User's theme preference */
  themePreference: ThemePreference;
  /** Current system theme (detected from OS) */
  systemTheme: 'light' | 'dark';
  /** ID of a task that was just created (for enter animation) */
  justCreatedTaskId: string | null;
  /** IDs of tasks currently being removed (for exit animation) */
  removingTaskIds: string[];
  /** Currently active overlay for keyboard shortcut suppression */
  activeOverlay: ActiveOverlay;
  /** Focus refs for elements that commands may need to focus */
  focusRefs: FocusRefs;
}

/**
 * UI store actions for manipulating UI state.
 */
export interface UIActions {
  // Sidebar Actions
  /** Toggle sidebar collapsed state */
  toggleSidebar: () => void;
  /** Set sidebar collapsed to specific value */
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Detail Panel Actions
  /** Open detail panel for a specific task */
  openDetailPanel: (taskId: string) => void;
  /**
   * Close detail panel but preserve selectedTaskId.
   * Use clearSelection to close panel AND clear selection.
   */
  closeDetailPanel: () => void;

  // Selection Actions
  /** Set the currently selected task ID */
  setSelectedTaskId: (taskId: string | null) => void;
  /** Set the current selection index for keyboard navigation */
  setSelectionIndex: (index: number) => void;
  /** Clear all selection state (taskId, index, and close panel) */
  clearSelection: () => void;

  // Modal Actions
  /** Open keyboard shortcuts modal */
  openShortcutsModal: () => void;
  /** Close keyboard shortcuts modal */
  closeShortcutsModal: () => void;
  /** Toggle keyboard shortcuts modal */
  toggleShortcutsModal: () => void;
  /** Open command palette */
  openCommandPalette: () => void;
  /** Close command palette */
  closeCommandPalette: () => void;
  /** Toggle command palette */
  toggleCommandPalette: () => void;

  // Mobile Sidebar Actions
  /** Open mobile sidebar overlay */
  openMobileSidebar: () => void;
  /** Close mobile sidebar overlay */
  closeMobileSidebar: () => void;
  /** Set mobile sidebar open state */
  setMobileSidebarOpen: (open: boolean) => void;

  // Theme Actions
  /** Set theme preference */
  setThemePreference: (preference: ThemePreference) => void;
  /** Cycle through themes: system -> light -> dark -> system */
  toggleTheme: () => void;
  /** Update the detected system theme */
  setSystemTheme: (theme: 'light' | 'dark') => void;

  // Reset Actions
  /** Reset transient state (for testing/debugging) */
  resetTransientState: () => void;

  // Animation Actions
  /** Set the ID of a just-created task for enter animation */
  setJustCreatedTaskId: (taskId: string | null) => void;
  /** Add a task ID to the removing list for exit animation */
  markTaskRemoving: (taskId: string) => void;
  /** Remove a task ID from the removing list after animation completes */
  clearRemovingTask: (taskId: string) => void;

  // Overlay Actions
  /** Set the active overlay for keyboard shortcut management */
  setActiveOverlay: (overlay: ActiveOverlay) => void;

  // Focus Ref Actions
  /** Set a focus ref for a named element */
  setFocusRef: (key: keyof FocusRefs, element: HTMLElement | null) => void;
}
