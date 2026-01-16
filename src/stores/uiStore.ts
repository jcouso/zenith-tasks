// src/stores/uiStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  NO_SELECTION,
  type UIState,
  type UIActions,
  type ThemePreference,
  type FocusRefs,
} from '@/types/ui';
import { getSystemTheme, applyTheme, computeEffectiveTheme } from '@/lib/theme-utils';

// Re-export NO_SELECTION for convenient access by store consumers
export { NO_SELECTION } from '@/types/ui';

/**
 * Complete UI store type combining state and actions.
 */
export type UIStore = UIState & UIActions;

/**
 * Initial state for transient (non-persisted) UI state.
 * Reset on page load and available via resetTransientState action.
 */
/**
 * Initial focus refs state.
 */
const INITIAL_FOCUS_REFS: FocusRefs = {
  newTaskInput: null,
  searchInput: null,
};

const INITIAL_TRANSIENT_STATE = {
  detailPanelOpen: false,
  selectedTaskId: null,
  currentSelectionIndex: NO_SELECTION,
  isShortcutsModalOpen: false,
  isCommandPaletteOpen: false,
  mobileSidebarOpen: false,
  justCreatedTaskId: null,
  removingTaskIds: [] as string[],
  activeOverlay: null as 'modal' | 'palette' | 'detail' | null,
  focusRefs: INITIAL_FOCUS_REFS,
};

/**
 * UI Store for managing application UI state.
 *
 * Design decisions:
 * - Selective persistence: Only user preferences (sidebarCollapsed, themePreference) are persisted
 * - Transient state resets on page load for clean UX
 * - Pure selector functions to avoid stale closure issues
 * - Theme toggle cycles: system -> light -> dark -> system for predictable UX
 */
export const useUIStore = create<UIStore>()(
  persist(
    (set, get) => ({
      // ========================================================================
      // Initial State
      // ========================================================================
      sidebarCollapsed: false,
      ...INITIAL_TRANSIENT_STATE,
      themePreference: 'system',
      systemTheme: getSystemTheme(),

      // ========================================================================
      // Sidebar Actions
      // ========================================================================
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      // ========================================================================
      // Detail Panel Actions
      // ========================================================================
      // Note: closeDetailPanel preserves selectedTaskId for "peek" behavior
      // Use clearSelection to close panel AND clear selection
      openDetailPanel: (taskId) => set({ detailPanelOpen: true, selectedTaskId: taskId }),
      closeDetailPanel: () => set({ detailPanelOpen: false }),

      // ========================================================================
      // Selection Actions
      // ========================================================================
      setSelectedTaskId: (taskId) => set({ selectedTaskId: taskId }),
      setSelectionIndex: (index) => {
        // Validate: handle NaN, Infinity, and ensure NO_SELECTION (-1) minimum
        // Floor to handle floating point values, default to NO_SELECTION for invalid inputs
        const validIndex = Number.isFinite(index)
          ? Math.max(NO_SELECTION, Math.floor(index))
          : NO_SELECTION;
        set({ currentSelectionIndex: validIndex });
      },
      clearSelection: () =>
        set({
          selectedTaskId: null,
          currentSelectionIndex: NO_SELECTION,
          detailPanelOpen: false,
        }),

      // ========================================================================
      // Modal Actions
      // ========================================================================
      openShortcutsModal: () => set({ isShortcutsModalOpen: true }),
      closeShortcutsModal: () => set({ isShortcutsModalOpen: false }),
      toggleShortcutsModal: () => set((s) => ({ isShortcutsModalOpen: !s.isShortcutsModalOpen })),
      openCommandPalette: () => set({ isCommandPaletteOpen: true }),
      closeCommandPalette: () => set({ isCommandPaletteOpen: false }),
      toggleCommandPalette: () => set((s) => ({ isCommandPaletteOpen: !s.isCommandPaletteOpen })),

      // ========================================================================
      // Mobile Sidebar Actions
      // ========================================================================
      openMobileSidebar: () => set({ mobileSidebarOpen: true }),
      closeMobileSidebar: () => set({ mobileSidebarOpen: false }),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

      // ========================================================================
      // Theme Actions
      // ========================================================================
      setThemePreference: (preference) => {
        set({ themePreference: preference });
        applyTheme(computeEffectiveTheme(preference, get().systemTheme));
      },

      // Cycles: system -> light -> dark -> system
      toggleTheme: () => {
        const { themePreference, systemTheme } = get();
        const cycle: Record<ThemePreference, ThemePreference> = {
          system: 'light',
          light: 'dark',
          dark: 'system',
        };
        const newPref = cycle[themePreference];
        set({ themePreference: newPref });
        applyTheme(computeEffectiveTheme(newPref, systemTheme));
      },

      setSystemTheme: (theme) => {
        set({ systemTheme: theme });
        if (get().themePreference === 'system') {
          applyTheme(theme);
        }
      },

      // ========================================================================
      // Reset Actions
      // ========================================================================
      resetTransientState: () => set(INITIAL_TRANSIENT_STATE),

      // ========================================================================
      // Animation Actions
      // ========================================================================
      setJustCreatedTaskId: (taskId) => set({ justCreatedTaskId: taskId }),
      markTaskRemoving: (taskId) =>
        set((s) => ({
          removingTaskIds: s.removingTaskIds.includes(taskId)
            ? s.removingTaskIds
            : [...s.removingTaskIds, taskId],
        })),
      clearRemovingTask: (taskId) =>
        set((s) => ({
          removingTaskIds: s.removingTaskIds.filter((id) => id !== taskId),
        })),

      // ========================================================================
      // Overlay Actions
      // ========================================================================
      setActiveOverlay: (overlay) => set({ activeOverlay: overlay }),

      // ========================================================================
      // Focus Ref Actions
      // ========================================================================
      setFocusRef: (key, element) =>
        set((state) => ({
          focusRefs: { ...state.focusRefs, [key]: element },
        })),
    }),
    {
      name: 'taskflow-ui',
      storage: createJSONStorage(() => localStorage),
      // Only persist user preferences, not transient state
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        themePreference: state.themePreference,
      }),
      onRehydrateStorage: () => (state: UIStore | undefined) => {
        if (state) {
          // Always use fresh system theme at rehydration time
          const freshSystemTheme = getSystemTheme();
          const effectiveTheme = computeEffectiveTheme(state.themePreference, freshSystemTheme);
          applyTheme(effectiveTheme);
        }
      },
    }
  )
);

// ============================================================================
// Pure Selector Functions (avoid stale closures)
// ============================================================================

/** Select sidebar collapsed state */
export const selectSidebarCollapsed = (state: UIStore) => state.sidebarCollapsed;

/** Select detail panel open state */
export const selectDetailPanelOpen = (state: UIStore) => state.detailPanelOpen;

/** Select currently selected task ID */
export const selectSelectedTaskId = (state: UIStore) => state.selectedTaskId;

/** Select current selection index for keyboard navigation */
export const selectCurrentSelectionIndex = (state: UIStore) => state.currentSelectionIndex;

/** Select shortcuts modal open state */
export const selectIsShortcutsModalOpen = (state: UIStore) => state.isShortcutsModalOpen;

/** Select command palette open state */
export const selectIsCommandPaletteOpen = (state: UIStore) => state.isCommandPaletteOpen;

/** Select mobile sidebar open state */
export const selectMobileSidebarOpen = (state: UIStore) => state.mobileSidebarOpen;

/** Select user's theme preference */
export const selectThemePreference = (state: UIStore) => state.themePreference;

/** Select detected system theme */
export const selectSystemTheme = (state: UIStore) => state.systemTheme;

// ============================================================================
// Derived Selectors
// ============================================================================

/**
 * Compute effective theme based on preference and system theme.
 * Pure function that takes state as parameter to avoid stale closures.
 */
export const selectEffectiveTheme = (state: UIStore): 'light' | 'dark' =>
  computeEffectiveTheme(state.themePreference, state.systemTheme);

/**
 * Check if any modal is currently open.
 * Useful for disabling keyboard navigation when a modal is active.
 */
export const selectIsAnyModalOpen = (state: UIStore) =>
  state.isShortcutsModalOpen || state.isCommandPaletteOpen;

/**
 * Check if dark mode is active.
 * Convenience selector for components that just need a boolean.
 */
export const selectIsDarkMode = (state: UIStore): boolean => selectEffectiveTheme(state) === 'dark';

/** Select the ID of a just-created task for enter animation */
export const selectJustCreatedTaskId = (state: UIStore) => state.justCreatedTaskId;

/** Select IDs of tasks currently being removed for exit animation */
export const selectRemovingTaskIds = (state: UIStore) => state.removingTaskIds;

/** Select the currently active overlay */
export const selectActiveOverlay = (state: UIStore) => state.activeOverlay;

/**
 * Create a selector to check if a specific task is being removed.
 * @param taskId - The task ID to check
 */
export const selectIsTaskRemoving =
  (taskId: string) =>
  (state: UIStore): boolean =>
    state.removingTaskIds.includes(taskId);

/** Select focus refs for elements that commands may need to focus */
export const selectFocusRefs = (state: UIStore) => state.focusRefs;
