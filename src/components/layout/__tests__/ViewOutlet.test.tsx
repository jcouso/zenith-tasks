// src/components/layout/__tests__/ViewOutlet.test.tsx

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { ViewOutlet } from '../ViewOutlet';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';
import type { ViewType } from '@/stores/types';

// Mock matchMedia for consistent testing
function mockMatchMedia(options: { isDesktop?: boolean } = {}) {
  const { isDesktop = true } = options;

  window.matchMedia = vi.fn((query: string) => {
    let matches = false;

    if (query === '(min-width: 1024px)') {
      matches = isDesktop;
    } else if (query === '(min-width: 640px)') {
      matches = isDesktop;
    }

    return {
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;
  });
}

// Reset stores between tests
function resetStores() {
  useUIStore.setState({
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    detailPanelOpen: false,
    selectedTaskId: null,
    currentSelectionIndex: -1,
    isShortcutsModalOpen: false,
    isCommandPaletteOpen: false,
    themePreference: 'system',
    systemTheme: 'light',
    justCreatedTaskId: null,
    removingTaskIds: [],
    activeOverlay: null,
    focusRefs: { newTaskInput: null, searchInput: null },
  });

  useViewStore.setState({
    currentView: 'inbox',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
    projectsViewFilter: { type: 'all' },
    tagsViewFilter: { type: 'all' },
  });

  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('ViewOutlet', () => {
  beforeEach(() => {
    resetStores();
    mockMatchMedia({ isDesktop: true });
    // Suppress console.error for invalid view ID tests
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders the view outlet container', () => {
      render(<ViewOutlet />);

      expect(screen.getByTestId('view-outlet')).toBeInTheDocument();
    });

    it('renders inbox view by default', async () => {
      render(<ViewOutlet />);

      // Wait for lazy-loaded component with extended timeout for parallel test execution
      await waitFor(
        () => {
          expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
        },
        { timeout: 5000 }
      );
    });

    // Note: Testing skeleton during lazy load is not reliable in vitest
    // because lazy imports resolve too quickly. The ViewSkeleton component
    // has its own unit tests for rendering behavior.
  });

  describe('view routing', () => {
    it('renders today view when currentView is today', async () => {
      act(() => {
        useViewStore.setState({ currentView: 'today' });
      });

      render(<ViewOutlet />);

      await waitFor(() => {
        expect(screen.getByTestId('today-view')).toBeInTheDocument();
      });
    });

    it('renders someday view when currentView is someday', async () => {
      act(() => {
        useViewStore.setState({ currentView: 'someday' });
      });

      render(<ViewOutlet />);

      await waitFor(() => {
        expect(screen.getByTestId('someday-view')).toBeInTheDocument();
      });
    });

    it('renders completed view when currentView is completed', async () => {
      act(() => {
        useViewStore.setState({ currentView: 'completed' });
      });

      render(<ViewOutlet />);

      await waitFor(() => {
        expect(screen.getByTestId('completed-view')).toBeInTheDocument();
      });
    });

    it('renders correct view when store changes', async () => {
      const { rerender } = render(<ViewOutlet />);

      // Initially should show inbox
      await waitFor(() => {
        expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
      });

      // Change view to today
      act(() => {
        useViewStore.setState({ currentView: 'today' });
      });

      rerender(<ViewOutlet />);

      // Should now show today view
      await waitFor(() => {
        expect(screen.getByTestId('today-view')).toBeInTheDocument();
      });
    });
  });

  describe('edge cases', () => {
    it('falls back to inbox for invalid view ID', async () => {
      // Force invalid state
      act(() => {
        useViewStore.setState({ currentView: 'invalid' as ViewType });
      });

      render(<ViewOutlet />);

      // Should fall back to inbox
      await waitFor(() => {
        expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
      });

      // Should log error
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Invalid view ID'));
    });
  });
});
