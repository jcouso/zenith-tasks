// src/stores/__tests__/uiStore.test.ts
import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  useUIStore,
  NO_SELECTION,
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
  selectIsDarkMode,
  selectJustCreatedTaskId,
  selectRemovingTaskIds,
  selectIsTaskRemoving,
} from '../uiStore';
import type { ThemePreference } from '@/types/ui';

/** Type for our mock MediaQueryList */
interface MockMediaQueryList {
  matches: boolean;
  media: string;
  onchange: null;
  addListener: Mock;
  removeListener: Mock;
  addEventListener: Mock;
  removeEventListener: Mock;
  dispatchEvent: Mock;
  _simulateChange: (newMatches: boolean) => void;
  _getListeners: () => ((e: MediaQueryListEvent) => void)[];
}

/** Create a mock matchMedia function that tracks listeners */
function createMatchMediaMock(initialMatches: boolean): {
  mock: Mock<(query: string) => MockMediaQueryList>;
  getLastResult: () => MockMediaQueryList | null;
} {
  const listeners: ((e: MediaQueryListEvent) => void)[] = [];
  let lastResult: MockMediaQueryList | null = null;

  const mock = vi.fn((query: string): MockMediaQueryList => {
    const result: MockMediaQueryList = {
      matches: initialMatches,
      media: query,
      onchange: null,
      addListener: vi.fn((listener: (e: MediaQueryListEvent) => void) => {
        listeners.push(listener);
      }),
      removeListener: vi.fn((listener: (e: MediaQueryListEvent) => void) => {
        const index = listeners.indexOf(listener);
        if (index > -1) listeners.splice(index, 1);
      }),
      addEventListener: vi.fn((_type: string, listener: (e: MediaQueryListEvent) => void) => {
        listeners.push(listener);
      }),
      removeEventListener: vi.fn((_type: string, listener: (e: MediaQueryListEvent) => void) => {
        const index = listeners.indexOf(listener);
        if (index > -1) listeners.splice(index, 1);
      }),
      dispatchEvent: vi.fn(),
      _simulateChange: (newMatches: boolean) => {
        listeners.forEach((listener) => {
          listener({ matches: newMatches } as MediaQueryListEvent);
        });
      },
      _getListeners: () => listeners,
    };
    lastResult = result;
    return result;
  });

  return {
    mock,
    getLastResult: () => lastResult,
  };
}

// Reset store and DOM state
function resetStore() {
  useUIStore.setState({
    sidebarCollapsed: false,
    detailPanelOpen: false,
    selectedTaskId: null,
    currentSelectionIndex: -1,
    isShortcutsModalOpen: false,
    isCommandPaletteOpen: false,
    themePreference: 'system',
    systemTheme: 'light',
    justCreatedTaskId: null,
    removingTaskIds: [],
  });
  // Clear dark class from document
  document.documentElement.classList.remove('dark');
}

describe('uiStore', () => {
  beforeEach(() => {
    resetStore();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  // ==========================================================================
  // Initial State Tests
  // ==========================================================================
  describe('initial state', () => {
    it('should have correct defaults', () => {
      const state = useUIStore.getState();
      expect(state.sidebarCollapsed).toBe(false);
      expect(state.detailPanelOpen).toBe(false);
      expect(state.selectedTaskId).toBeNull();
      expect(state.currentSelectionIndex).toBe(-1);
      expect(state.isShortcutsModalOpen).toBe(false);
      expect(state.isCommandPaletteOpen).toBe(false);
      expect(state.themePreference).toBe('system');
    });

    it('should have systemTheme based on matchMedia', () => {
      // Default mock returns light theme
      const state = useUIStore.getState();
      expect(['light', 'dark']).toContain(state.systemTheme);
    });

    it('initial currentSelectionIndex equals NO_SELECTION', () => {
      const state = useUIStore.getState();
      expect(state.currentSelectionIndex).toBe(NO_SELECTION);
    });
  });

  // ==========================================================================
  // NO_SELECTION Constant Tests
  // ==========================================================================
  describe('NO_SELECTION constant', () => {
    it('is exported and equals -1', () => {
      expect(NO_SELECTION).toBe(-1);
    });

    it('is used consistently for no selection state', () => {
      // Set a selection
      act(() => {
        useUIStore.getState().setSelectionIndex(5);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(5);

      // Clear selection using clearSelection
      act(() => {
        useUIStore.getState().clearSelection();
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(NO_SELECTION);

      // Set another selection
      act(() => {
        useUIStore.getState().setSelectionIndex(3);
      });

      // Clear by setting NO_SELECTION directly
      act(() => {
        useUIStore.getState().setSelectionIndex(NO_SELECTION);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(NO_SELECTION);
    });
  });

  // ==========================================================================
  // Sidebar Tests
  // ==========================================================================
  describe('toggleSidebar', () => {
    it('should flip sidebarCollapsed state each time', () => {
      expect(useUIStore.getState().sidebarCollapsed).toBe(false);

      act(() => {
        useUIStore.getState().toggleSidebar();
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(true);

      act(() => {
        useUIStore.getState().toggleSidebar();
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(false);
    });
  });

  describe('setSidebarCollapsed', () => {
    it('should set exact value - true', () => {
      act(() => {
        useUIStore.getState().setSidebarCollapsed(true);
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(true);
    });

    it('should set exact value - false', () => {
      // First set to true
      act(() => {
        useUIStore.getState().setSidebarCollapsed(true);
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(true);

      // Then set to false
      act(() => {
        useUIStore.getState().setSidebarCollapsed(false);
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(false);
    });
  });

  // ==========================================================================
  // Detail Panel Tests
  // ==========================================================================
  describe('openDetailPanel', () => {
    it('should set taskId and open panel', () => {
      const taskId = 'task-123';

      act(() => {
        useUIStore.getState().openDetailPanel(taskId);
      });

      const state = useUIStore.getState();
      expect(state.detailPanelOpen).toBe(true);
      expect(state.selectedTaskId).toBe(taskId);
    });

    it('should update taskId when panel already open', () => {
      act(() => {
        useUIStore.getState().openDetailPanel('task-1');
      });

      expect(useUIStore.getState().selectedTaskId).toBe('task-1');
      expect(useUIStore.getState().detailPanelOpen).toBe(true);

      act(() => {
        useUIStore.getState().openDetailPanel('task-2');
      });

      expect(useUIStore.getState().selectedTaskId).toBe('task-2');
      expect(useUIStore.getState().detailPanelOpen).toBe(true);
    });
  });

  describe('closeDetailPanel', () => {
    it('should close panel but preserve selectedTaskId', () => {
      const taskId = 'task-123';

      // Open panel with task
      act(() => {
        useUIStore.getState().openDetailPanel(taskId);
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(true);
      expect(useUIStore.getState().selectedTaskId).toBe(taskId);

      // Close panel
      act(() => {
        useUIStore.getState().closeDetailPanel();
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(false);
      expect(useUIStore.getState().selectedTaskId).toBe(taskId); // Preserved!
    });
  });

  describe('selection and panel state interaction', () => {
    it('closeDetailPanel preserves selectedTaskId for peek behavior', () => {
      // Open panel with task
      act(() => {
        useUIStore.getState().openDetailPanel('task-1');
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(true);
      expect(useUIStore.getState().selectedTaskId).toBe('task-1');

      // Close panel - peek mode preserves selection
      act(() => {
        useUIStore.getState().closeDetailPanel();
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(false);
      expect(useUIStore.getState().selectedTaskId).toBe('task-1'); // Preserved for peek
    });

    it('clearSelection resets both selection and panel', () => {
      // Open panel with task
      act(() => {
        useUIStore.getState().openDetailPanel('task-1');
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(true);
      expect(useUIStore.getState().selectedTaskId).toBe('task-1');

      // Clear selection - full reset
      act(() => {
        useUIStore.getState().clearSelection();
      });

      expect(useUIStore.getState().detailPanelOpen).toBe(false);
      expect(useUIStore.getState().selectedTaskId).toBeNull(); // Cleared
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
    });

    it('demonstrates the different use cases for each action', () => {
      // Use case 1: User opens task detail, then closes panel but wants quick reopen
      act(() => {
        useUIStore.getState().openDetailPanel('task-abc');
        useUIStore.getState().setSelectionIndex(3);
      });

      // Close panel (peek mode)
      act(() => {
        useUIStore.getState().closeDetailPanel();
      });

      // Selection state preserved - user can press Enter to reopen same task
      expect(useUIStore.getState().selectedTaskId).toBe('task-abc');
      expect(useUIStore.getState().currentSelectionIndex).toBe(3);

      // Use case 2: User presses Escape - wants full reset
      act(() => {
        useUIStore.getState().openDetailPanel('task-xyz');
      });

      act(() => {
        useUIStore.getState().clearSelection();
      });

      // Full reset - no task selected, ready for fresh navigation
      expect(useUIStore.getState().selectedTaskId).toBeNull();
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
      expect(useUIStore.getState().detailPanelOpen).toBe(false);
    });
  });

  // ==========================================================================
  // Selection Tests
  // ==========================================================================
  describe('setSelectedTaskId', () => {
    it('should set various task IDs', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-abc');
      });
      expect(useUIStore.getState().selectedTaskId).toBe('task-abc');

      act(() => {
        useUIStore.getState().setSelectedTaskId('another-task');
      });
      expect(useUIStore.getState().selectedTaskId).toBe('another-task');
    });

    it('should set to null', () => {
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-123');
      });
      expect(useUIStore.getState().selectedTaskId).toBe('task-123');

      act(() => {
        useUIStore.getState().setSelectedTaskId(null);
      });
      expect(useUIStore.getState().selectedTaskId).toBeNull();
    });
  });

  describe('setSelectionIndex', () => {
    it('should set index 0', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(0);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(0);
    });

    it('should set positive index', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(5);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(5);

      act(() => {
        useUIStore.getState().setSelectionIndex(100);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(100);
    });

    it('should set -1 for no selection', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(5);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(5);

      act(() => {
        useUIStore.getState().setSelectionIndex(-1);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
    });

    it('should normalize invalid values (<-1) to -1', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(-5);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);

      act(() => {
        useUIStore.getState().setSelectionIndex(-100);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
    });

    it('should handle NaN by setting -1', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(NaN);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
    });

    it('should handle Infinity by setting -1', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(Infinity);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);

      act(() => {
        useUIStore.getState().setSelectionIndex(-Infinity);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
    });

    it('should floor floating point values', () => {
      act(() => {
        useUIStore.getState().setSelectionIndex(2.7);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(2);

      act(() => {
        useUIStore.getState().setSelectionIndex(5.9);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(5);

      act(() => {
        useUIStore.getState().setSelectionIndex(0.5);
      });
      expect(useUIStore.getState().currentSelectionIndex).toBe(0);
    });
  });

  describe('clearSelection', () => {
    it('should reset taskId, index, and close panel', () => {
      // Set up selection state
      act(() => {
        useUIStore.setState({
          selectedTaskId: 'task-123',
          currentSelectionIndex: 5,
          detailPanelOpen: true,
        });
      });

      expect(useUIStore.getState().selectedTaskId).toBe('task-123');
      expect(useUIStore.getState().currentSelectionIndex).toBe(5);
      expect(useUIStore.getState().detailPanelOpen).toBe(true);

      // Clear selection
      act(() => {
        useUIStore.getState().clearSelection();
      });

      expect(useUIStore.getState().selectedTaskId).toBeNull();
      expect(useUIStore.getState().currentSelectionIndex).toBe(-1);
      expect(useUIStore.getState().detailPanelOpen).toBe(false);
    });
  });

  // ==========================================================================
  // Shortcuts Modal Tests
  // ==========================================================================
  describe('openShortcutsModal', () => {
    it('should set isShortcutsModalOpen to true', () => {
      expect(useUIStore.getState().isShortcutsModalOpen).toBe(false);

      act(() => {
        useUIStore.getState().openShortcutsModal();
      });

      expect(useUIStore.getState().isShortcutsModalOpen).toBe(true);
    });
  });

  describe('closeShortcutsModal', () => {
    it('should set isShortcutsModalOpen to false', () => {
      act(() => {
        useUIStore.setState({ isShortcutsModalOpen: true });
      });
      expect(useUIStore.getState().isShortcutsModalOpen).toBe(true);

      act(() => {
        useUIStore.getState().closeShortcutsModal();
      });

      expect(useUIStore.getState().isShortcutsModalOpen).toBe(false);
    });
  });

  describe('toggleShortcutsModal', () => {
    it('should flip modal state', () => {
      expect(useUIStore.getState().isShortcutsModalOpen).toBe(false);

      act(() => {
        useUIStore.getState().toggleShortcutsModal();
      });
      expect(useUIStore.getState().isShortcutsModalOpen).toBe(true);

      act(() => {
        useUIStore.getState().toggleShortcutsModal();
      });
      expect(useUIStore.getState().isShortcutsModalOpen).toBe(false);
    });
  });

  // ==========================================================================
  // Command Palette Tests
  // ==========================================================================
  describe('openCommandPalette', () => {
    it('should set isCommandPaletteOpen to true', () => {
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);

      act(() => {
        useUIStore.getState().openCommandPalette();
      });

      expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);
    });
  });

  describe('closeCommandPalette', () => {
    it('should set isCommandPaletteOpen to false', () => {
      act(() => {
        useUIStore.setState({ isCommandPaletteOpen: true });
      });
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);

      act(() => {
        useUIStore.getState().closeCommandPalette();
      });

      expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);
    });
  });

  describe('toggleCommandPalette', () => {
    it('should flip palette state', () => {
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);

      act(() => {
        useUIStore.getState().toggleCommandPalette();
      });
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);

      act(() => {
        useUIStore.getState().toggleCommandPalette();
      });
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);
    });
  });

  describe('modal independence', () => {
    it('opening one modal should not affect the other', () => {
      // Open shortcuts modal
      act(() => {
        useUIStore.getState().openShortcutsModal();
      });

      expect(useUIStore.getState().isShortcutsModalOpen).toBe(true);
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(false);

      // Open command palette (shortcuts modal should stay open)
      act(() => {
        useUIStore.getState().openCommandPalette();
      });

      expect(useUIStore.getState().isShortcutsModalOpen).toBe(true);
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);

      // Close shortcuts modal (command palette should stay open)
      act(() => {
        useUIStore.getState().closeShortcutsModal();
      });

      expect(useUIStore.getState().isShortcutsModalOpen).toBe(false);
      expect(useUIStore.getState().isCommandPaletteOpen).toBe(true);
    });
  });

  // ==========================================================================
  // Theme Tests
  // ==========================================================================
  describe('setThemePreference', () => {
    it('should accept light preference', () => {
      act(() => {
        useUIStore.getState().setThemePreference('light');
      });
      expect(useUIStore.getState().themePreference).toBe('light');
    });

    it('should accept dark preference', () => {
      act(() => {
        useUIStore.getState().setThemePreference('dark');
      });
      expect(useUIStore.getState().themePreference).toBe('dark');
    });

    it('should accept system preference', () => {
      act(() => {
        useUIStore.getState().setThemePreference('light');
      });
      expect(useUIStore.getState().themePreference).toBe('light');

      act(() => {
        useUIStore.getState().setThemePreference('system');
      });
      expect(useUIStore.getState().themePreference).toBe('system');
    });

    it('should apply dark class when preference is dark', () => {
      act(() => {
        useUIStore.getState().setThemePreference('dark');
      });
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('should remove dark class when preference is light', () => {
      // First set dark
      document.documentElement.classList.add('dark');

      act(() => {
        useUIStore.getState().setThemePreference('light');
      });
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('toggleTheme', () => {
    it('should cycle system -> light -> dark -> system', () => {
      // Start at system
      expect(useUIStore.getState().themePreference).toBe('system');

      // system -> light
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('light');

      // light -> dark
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('dark');

      // dark -> system
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('system');
    });

    it('toggleTheme called 3 times completes full cycle and returns to original', () => {
      // Start at system
      expect(useUIStore.getState().themePreference).toBe('system');

      // Call toggleTheme 3 times in rapid succession
      act(() => {
        useUIStore.getState().toggleTheme();
        useUIStore.getState().toggleTheme();
        useUIStore.getState().toggleTheme();
      });

      // Should be back at system
      expect(useUIStore.getState().themePreference).toBe('system');
    });

    it('toggleTheme works correctly from light initial state', () => {
      // Set initial state to light
      act(() => {
        useUIStore.setState({ themePreference: 'light' });
      });

      // light -> dark -> system -> light
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('dark');

      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('system');

      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('light');
    });

    it('toggleTheme works correctly from dark initial state', () => {
      // Set initial state to dark
      act(() => {
        useUIStore.setState({ themePreference: 'dark' });
      });

      // dark -> system -> light -> dark
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('system');

      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('light');

      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(useUIStore.getState().themePreference).toBe('dark');
    });

    it('applies correct theme class after each toggle', () => {
      // Clean state
      document.documentElement.classList.remove('dark');
      act(() => {
        useUIStore.setState({ themePreference: 'system', systemTheme: 'light' });
      });

      // system (light) -> light
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      // light -> dark
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(document.documentElement.classList.contains('dark')).toBe(true);

      // dark -> system (light)
      act(() => {
        useUIStore.getState().toggleTheme();
      });
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  describe('setSystemTheme', () => {
    it('should update systemTheme', () => {
      act(() => {
        useUIStore.getState().setSystemTheme('dark');
      });
      expect(useUIStore.getState().systemTheme).toBe('dark');

      act(() => {
        useUIStore.getState().setSystemTheme('light');
      });
      expect(useUIStore.getState().systemTheme).toBe('light');
    });

    it('should apply theme when preference is system', () => {
      // Set preference to system
      act(() => {
        useUIStore.setState({ themePreference: 'system' });
      });

      // Change system theme to dark
      act(() => {
        useUIStore.getState().setSystemTheme('dark');
      });

      expect(document.documentElement.classList.contains('dark')).toBe(true);

      // Change system theme to light
      act(() => {
        useUIStore.getState().setSystemTheme('light');
      });

      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('should NOT apply theme when preference is explicit', () => {
      // Set explicit preference to light
      act(() => {
        useUIStore.getState().setThemePreference('light');
      });
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      // Change system theme to dark
      act(() => {
        useUIStore.getState().setSystemTheme('dark');
      });

      // Dark class should NOT be applied because preference is 'light'
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });
  });

  // ==========================================================================
  // Selector Tests
  // ==========================================================================
  describe('selectEffectiveTheme', () => {
    it('should return correct computed value for all combinations', () => {
      const testCases: {
        preference: ThemePreference;
        systemTheme: 'light' | 'dark';
        expected: 'light' | 'dark';
      }[] = [
        { preference: 'light', systemTheme: 'light', expected: 'light' },
        { preference: 'light', systemTheme: 'dark', expected: 'light' },
        { preference: 'dark', systemTheme: 'light', expected: 'dark' },
        { preference: 'dark', systemTheme: 'dark', expected: 'dark' },
        { preference: 'system', systemTheme: 'light', expected: 'light' },
        { preference: 'system', systemTheme: 'dark', expected: 'dark' },
      ];

      for (const { preference, systemTheme, expected } of testCases) {
        act(() => {
          useUIStore.setState({ themePreference: preference, systemTheme });
        });
        const state = useUIStore.getState();
        expect(selectEffectiveTheme(state)).toBe(expected);
      }
    });

    it('should return correct value after state changes (stale closure test)', () => {
      // Set initial state
      act(() => {
        useUIStore.setState({ themePreference: 'system', systemTheme: 'light' });
      });

      expect(selectEffectiveTheme(useUIStore.getState())).toBe('light');

      // Change system theme
      act(() => {
        useUIStore.getState().setSystemTheme('dark');
      });

      // Selector should reflect new state (not stale)
      expect(selectEffectiveTheme(useUIStore.getState())).toBe('dark');

      // Change preference
      act(() => {
        useUIStore.getState().setThemePreference('light');
      });

      // Should now return light regardless of system theme
      expect(selectEffectiveTheme(useUIStore.getState())).toBe('light');
    });
  });

  describe('selectIsDarkMode', () => {
    it('should return true when effective theme is dark', () => {
      act(() => {
        useUIStore.setState({ themePreference: 'dark', systemTheme: 'light' });
      });
      expect(selectIsDarkMode(useUIStore.getState())).toBe(true);
    });

    it('should return false when effective theme is light', () => {
      act(() => {
        useUIStore.setState({ themePreference: 'light', systemTheme: 'dark' });
      });
      expect(selectIsDarkMode(useUIStore.getState())).toBe(false);
    });

    it('should follow system theme when preference is system', () => {
      act(() => {
        useUIStore.setState({ themePreference: 'system', systemTheme: 'dark' });
      });
      expect(selectIsDarkMode(useUIStore.getState())).toBe(true);

      act(() => {
        useUIStore.setState({ themePreference: 'system', systemTheme: 'light' });
      });
      expect(selectIsDarkMode(useUIStore.getState())).toBe(false);
    });
  });

  describe('selectIsAnyModalOpen', () => {
    it('should return false when no modal is open', () => {
      const state = useUIStore.getState();
      expect(selectIsAnyModalOpen(state)).toBe(false);
    });

    it('should return true when shortcuts modal is open', () => {
      act(() => {
        useUIStore.getState().openShortcutsModal();
      });
      expect(selectIsAnyModalOpen(useUIStore.getState())).toBe(true);
    });

    it('should return true when command palette is open', () => {
      act(() => {
        useUIStore.getState().openCommandPalette();
      });
      expect(selectIsAnyModalOpen(useUIStore.getState())).toBe(true);
    });

    it('should return true when both modals are open', () => {
      act(() => {
        useUIStore.setState({
          isShortcutsModalOpen: true,
          isCommandPaletteOpen: true,
        });
      });
      expect(selectIsAnyModalOpen(useUIStore.getState())).toBe(true);
    });
  });

  describe('pure selectors', () => {
    it('selectSidebarCollapsed returns correct value', () => {
      expect(selectSidebarCollapsed(useUIStore.getState())).toBe(false);
      act(() => {
        useUIStore.getState().toggleSidebar();
      });
      expect(selectSidebarCollapsed(useUIStore.getState())).toBe(true);
    });

    it('selectDetailPanelOpen returns correct value', () => {
      expect(selectDetailPanelOpen(useUIStore.getState())).toBe(false);
      act(() => {
        useUIStore.getState().openDetailPanel('task-1');
      });
      expect(selectDetailPanelOpen(useUIStore.getState())).toBe(true);
    });

    it('selectSelectedTaskId returns correct value', () => {
      expect(selectSelectedTaskId(useUIStore.getState())).toBeNull();
      act(() => {
        useUIStore.getState().setSelectedTaskId('task-123');
      });
      expect(selectSelectedTaskId(useUIStore.getState())).toBe('task-123');
    });

    it('selectCurrentSelectionIndex returns correct value', () => {
      expect(selectCurrentSelectionIndex(useUIStore.getState())).toBe(-1);
      act(() => {
        useUIStore.getState().setSelectionIndex(5);
      });
      expect(selectCurrentSelectionIndex(useUIStore.getState())).toBe(5);
    });

    it('selectIsShortcutsModalOpen returns correct value', () => {
      expect(selectIsShortcutsModalOpen(useUIStore.getState())).toBe(false);
      act(() => {
        useUIStore.getState().openShortcutsModal();
      });
      expect(selectIsShortcutsModalOpen(useUIStore.getState())).toBe(true);
    });

    it('selectIsCommandPaletteOpen returns correct value', () => {
      expect(selectIsCommandPaletteOpen(useUIStore.getState())).toBe(false);
      act(() => {
        useUIStore.getState().openCommandPalette();
      });
      expect(selectIsCommandPaletteOpen(useUIStore.getState())).toBe(true);
    });

    it('selectThemePreference returns correct value', () => {
      expect(selectThemePreference(useUIStore.getState())).toBe('system');
      act(() => {
        useUIStore.getState().setThemePreference('dark');
      });
      expect(selectThemePreference(useUIStore.getState())).toBe('dark');
    });

    it('selectSystemTheme returns correct value', () => {
      act(() => {
        useUIStore.getState().setSystemTheme('dark');
      });
      expect(selectSystemTheme(useUIStore.getState())).toBe('dark');
    });
  });

  // ==========================================================================
  // Reset Transient State Tests
  // ==========================================================================
  describe('resetTransientState', () => {
    it('should reset only transient state', () => {
      // Set up all state
      act(() => {
        useUIStore.setState({
          sidebarCollapsed: true,
          detailPanelOpen: true,
          selectedTaskId: 'task-123',
          currentSelectionIndex: 5,
          isShortcutsModalOpen: true,
          isCommandPaletteOpen: true,
          themePreference: 'dark',
          systemTheme: 'dark',
        });
      });

      // Reset transient state
      act(() => {
        useUIStore.getState().resetTransientState();
      });

      const state = useUIStore.getState();

      // Transient state should be reset
      expect(state.detailPanelOpen).toBe(false);
      expect(state.selectedTaskId).toBeNull();
      expect(state.currentSelectionIndex).toBe(-1);
      expect(state.isShortcutsModalOpen).toBe(false);
      expect(state.isCommandPaletteOpen).toBe(false);

      // Persisted state should be preserved
      expect(state.sidebarCollapsed).toBe(true);
      expect(state.themePreference).toBe('dark');
      expect(state.systemTheme).toBe('dark');
    });
  });

  // ==========================================================================
  // Persistence Tests
  // ==========================================================================
  describe('persistence', () => {
    it('should persist sidebarCollapsed', () => {
      act(() => {
        useUIStore.getState().setSidebarCollapsed(true);
      });

      const stored = localStorage.getItem('taskflow-ui');
      expect(stored).not.toBeNull();

      if (stored) {
        const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
        expect(parsed.state.sidebarCollapsed).toBe(true);
      }
    });

    it('should persist themePreference', () => {
      act(() => {
        useUIStore.getState().setThemePreference('dark');
      });

      const stored = localStorage.getItem('taskflow-ui');
      expect(stored).not.toBeNull();

      if (stored) {
        const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
        expect(parsed.state.themePreference).toBe('dark');
      }
    });

    it('should NOT persist transient state', () => {
      act(() => {
        useUIStore.setState({
          detailPanelOpen: true,
          selectedTaskId: 'task-123',
          currentSelectionIndex: 5,
          isShortcutsModalOpen: true,
          isCommandPaletteOpen: true,
        });
      });

      const stored = localStorage.getItem('taskflow-ui');

      if (stored) {
        const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
        // Transient state should not be in persisted state
        expect(parsed.state.detailPanelOpen).toBeUndefined();
        expect(parsed.state.selectedTaskId).toBeUndefined();
        expect(parsed.state.currentSelectionIndex).toBeUndefined();
        expect(parsed.state.isShortcutsModalOpen).toBeUndefined();
        expect(parsed.state.isCommandPaletteOpen).toBeUndefined();
      }
    });

    it('sidebarCollapsed persists across store recreation', () => {
      // Set sidebar to collapsed
      act(() => {
        useUIStore.getState().toggleSidebar();
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(true);

      // Verify it was persisted to localStorage with correct value
      const stored = localStorage.getItem('taskflow-ui');
      expect(stored).not.toBeNull();

      if (stored) {
        const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
        // This proves the value will be restored on next store creation
        expect(parsed.state.sidebarCollapsed).toBe(true);
      }

      // Toggle again to false
      act(() => {
        useUIStore.getState().toggleSidebar();
      });
      expect(useUIStore.getState().sidebarCollapsed).toBe(false);

      // Verify false value is also persisted
      const storedAfterToggle = localStorage.getItem('taskflow-ui');
      if (storedAfterToggle) {
        const parsed = JSON.parse(storedAfterToggle) as { state: Record<string, unknown> };
        expect(parsed.state.sidebarCollapsed).toBe(false);
      }
    });

    it('themePreference persists across store recreation', () => {
      // Cycle through all theme preferences and verify each is persisted
      const preferences: ThemePreference[] = ['light', 'dark', 'system'];

      for (const pref of preferences) {
        act(() => {
          useUIStore.getState().setThemePreference(pref);
        });
        expect(useUIStore.getState().themePreference).toBe(pref);

        // Verify it was persisted to localStorage
        const stored = localStorage.getItem('taskflow-ui');
        expect(stored).not.toBeNull();

        if (stored) {
          const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
          // This proves the value will be restored on next store creation
          expect(parsed.state.themePreference).toBe(pref);
        }
      }
    });
  });

  // ==========================================================================
  // Animation State Tests
  // ==========================================================================
  describe('animation state', () => {
    describe('setJustCreatedTaskId', () => {
      it('should set justCreatedTaskId to a task ID', () => {
        expect(useUIStore.getState().justCreatedTaskId).toBeNull();

        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-new-123');
        });

        expect(useUIStore.getState().justCreatedTaskId).toBe('task-new-123');
      });

      it('should set justCreatedTaskId to null', () => {
        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-123');
        });
        expect(useUIStore.getState().justCreatedTaskId).toBe('task-123');

        act(() => {
          useUIStore.getState().setJustCreatedTaskId(null);
        });
        expect(useUIStore.getState().justCreatedTaskId).toBeNull();
      });

      it('should replace existing justCreatedTaskId', () => {
        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-1');
        });
        expect(useUIStore.getState().justCreatedTaskId).toBe('task-1');

        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-2');
        });
        expect(useUIStore.getState().justCreatedTaskId).toBe('task-2');
      });
    });

    describe('markTaskRemoving', () => {
      it('should add task ID to removingTaskIds', () => {
        expect(useUIStore.getState().removingTaskIds).toEqual([]);

        act(() => {
          useUIStore.getState().markTaskRemoving('task-123');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual(['task-123']);
      });

      it('should add multiple task IDs', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-1');
          useUIStore.getState().markTaskRemoving('task-2');
          useUIStore.getState().markTaskRemoving('task-3');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual(['task-1', 'task-2', 'task-3']);
      });

      it('should not add duplicate task IDs', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-123');
          useUIStore.getState().markTaskRemoving('task-123');
          useUIStore.getState().markTaskRemoving('task-123');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual(['task-123']);
      });
    });

    describe('clearRemovingTask', () => {
      it('should remove task ID from removingTaskIds', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-1');
          useUIStore.getState().markTaskRemoving('task-2');
        });
        expect(useUIStore.getState().removingTaskIds).toEqual(['task-1', 'task-2']);

        act(() => {
          useUIStore.getState().clearRemovingTask('task-1');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual(['task-2']);
      });

      it('should handle clearing non-existent task ID gracefully', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-1');
        });

        act(() => {
          useUIStore.getState().clearRemovingTask('non-existent');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual(['task-1']);
      });

      it('should result in empty array when all tasks cleared', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-1');
          useUIStore.getState().markTaskRemoving('task-2');
        });

        act(() => {
          useUIStore.getState().clearRemovingTask('task-1');
          useUIStore.getState().clearRemovingTask('task-2');
        });

        expect(useUIStore.getState().removingTaskIds).toEqual([]);
      });
    });

    describe('animation selectors', () => {
      it('selectJustCreatedTaskId returns correct value', () => {
        expect(selectJustCreatedTaskId(useUIStore.getState())).toBeNull();

        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-new');
        });

        expect(selectJustCreatedTaskId(useUIStore.getState())).toBe('task-new');
      });

      it('selectRemovingTaskIds returns correct array', () => {
        expect(selectRemovingTaskIds(useUIStore.getState())).toEqual([]);

        act(() => {
          useUIStore.getState().markTaskRemoving('task-1');
          useUIStore.getState().markTaskRemoving('task-2');
        });

        expect(selectRemovingTaskIds(useUIStore.getState())).toEqual(['task-1', 'task-2']);
      });

      it('selectIsTaskRemoving returns correct boolean', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-123');
        });

        expect(selectIsTaskRemoving('task-123')(useUIStore.getState())).toBe(true);
        expect(selectIsTaskRemoving('other-task')(useUIStore.getState())).toBe(false);
      });
    });

    describe('animation state reset', () => {
      it('resetTransientState should clear animation state', () => {
        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-new');
          useUIStore.getState().markTaskRemoving('task-removing');
        });

        expect(useUIStore.getState().justCreatedTaskId).toBe('task-new');
        expect(useUIStore.getState().removingTaskIds).toEqual(['task-removing']);

        act(() => {
          useUIStore.getState().resetTransientState();
        });

        expect(useUIStore.getState().justCreatedTaskId).toBeNull();
        expect(useUIStore.getState().removingTaskIds).toEqual([]);
      });
    });

    describe('animation state is not persisted', () => {
      it('should NOT persist justCreatedTaskId', () => {
        act(() => {
          useUIStore.getState().setJustCreatedTaskId('task-123');
        });

        const stored = localStorage.getItem('taskflow-ui');
        if (stored) {
          const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
          expect(parsed.state.justCreatedTaskId).toBeUndefined();
        }
      });

      it('should NOT persist removingTaskIds', () => {
        act(() => {
          useUIStore.getState().markTaskRemoving('task-123');
        });

        const stored = localStorage.getItem('taskflow-ui');
        if (stored) {
          const parsed = JSON.parse(stored) as { state: Record<string, unknown> };
          expect(parsed.state.removingTaskIds).toBeUndefined();
        }
      });
    });
  });
});

// ==========================================================================
// useSystemThemeListener Hook Tests
// ==========================================================================
describe('useSystemThemeListener', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    resetStore();
    originalMatchMedia = window.matchMedia;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('should set up listener on mount', async () => {
    const { mock, getLastResult } = createMatchMediaMock(false);
    window.matchMedia = mock as unknown as typeof window.matchMedia;

    // Import the hook dynamically to ensure fresh mock
    const { useSystemThemeListener } = await import('@/hooks/useSystemThemeListener');

    const { unmount } = renderHook(() => useSystemThemeListener());

    // Verify matchMedia was called
    expect(mock).toHaveBeenCalledWith('(prefers-color-scheme: dark)');

    // Verify listener was added
    const result = getLastResult();
    expect(result?.addEventListener).toHaveBeenCalled();

    unmount();
  });

  it('should clean up on unmount', async () => {
    const { mock, getLastResult } = createMatchMediaMock(false);
    window.matchMedia = mock as unknown as typeof window.matchMedia;

    const { useSystemThemeListener } = await import('@/hooks/useSystemThemeListener');

    const { unmount } = renderHook(() => useSystemThemeListener());

    unmount();

    // Verify listener was removed
    const result = getLastResult();
    expect(result?.removeEventListener).toHaveBeenCalled();
  });

  it('should respond to system theme changes', async () => {
    const { mock, getLastResult } = createMatchMediaMock(false); // Start with light
    window.matchMedia = mock as unknown as typeof window.matchMedia;

    const { useSystemThemeListener } = await import('@/hooks/useSystemThemeListener');

    renderHook(() => useSystemThemeListener());

    // Initial state should be light
    expect(useUIStore.getState().systemTheme).toBe('light');

    // Simulate system theme change to dark
    act(() => {
      getLastResult()?._simulateChange(true);
    });

    expect(useUIStore.getState().systemTheme).toBe('dark');
  });

  it('should update store when system theme is detected as dark on mount', async () => {
    const { mock } = createMatchMediaMock(true); // Start with dark
    window.matchMedia = mock as unknown as typeof window.matchMedia;

    const { useSystemThemeListener } = await import('@/hooks/useSystemThemeListener');

    renderHook(() => useSystemThemeListener());

    // Initial state should be dark since system theme is dark
    expect(useUIStore.getState().systemTheme).toBe('dark');
  });
});
