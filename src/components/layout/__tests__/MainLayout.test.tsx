// src/components/layout/__tests__/MainLayout.test.tsx

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MainLayout } from '../MainLayout';
import { ToastProvider } from '@/hooks/useToast';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';
import type { ReactNode } from 'react';

// Wrapper component with required providers
function TestWrapper({ children }: { children: ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

// Helper to render with providers
function renderWithProviders(ui: ReactNode) {
  return render(ui, { wrapper: TestWrapper });
}

// Mock matchMedia for consistent testing
function mockMatchMedia(options: { isDesktop?: boolean; isTablet?: boolean; isMobile?: boolean }) {
  const { isDesktop = true, isTablet = false } = options;

  window.matchMedia = vi.fn((query: string) => {
    let matches = false;

    if (query === '(min-width: 1024px)') {
      matches = isDesktop;
    } else if (query === '(min-width: 640px)') {
      matches = isDesktop || isTablet;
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

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? `task-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'inbox' as TaskStatus,
    priority: 'p3',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    order: 0,
    ...overrides,
  };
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

describe('MainLayout', () => {
  beforeEach(() => {
    resetStores();
    mockMatchMedia({ isDesktop: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders the main layout container', () => {
      renderWithProviders(<MainLayout />);

      expect(screen.getByTestId('main-layout')).toBeInTheDocument();
    });

    it('renders Sidebar on desktop', () => {
      renderWithProviders(<MainLayout />);

      // Sidebar should be visible on desktop
      expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    });

    it('renders Header', () => {
      renderWithProviders(<MainLayout />);

      expect(screen.getByTestId('header')).toBeInTheDocument();
    });

    it('renders QuickCapture', () => {
      renderWithProviders(<MainLayout />);

      expect(screen.getByTestId('quick-capture')).toBeInTheDocument();
    });

    it('renders ViewOutlet with correct view', async () => {
      renderWithProviders(<MainLayout />);

      // Wait for lazy-loaded inbox view
      await waitFor(() => {
        expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
      });
    });

    it('renders all main sections - Sidebar, main content area', () => {
      renderWithProviders(<MainLayout />);

      // Sidebar
      expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();

      // Header
      expect(screen.getByTestId('header')).toBeInTheDocument();

      // QuickCapture
      expect(screen.getByTestId('quick-capture')).toBeInTheDocument();

      // ViewOutlet (content area)
      expect(screen.getByTestId('view-outlet')).toBeInTheDocument();
    });
  });

  describe('detail panel', () => {
    it('does not render DetailPanel when no task is selected', () => {
      renderWithProviders(<MainLayout />);

      expect(screen.queryByTestId('detail-panel')).not.toBeInTheDocument();
    });

    it('renders DetailPanel when task is selected and panel is open', async () => {
      const mockTask = createMockTask({ id: 'test-task-1' });

      act(() => {
        useTaskStore.setState({
          tasks: { [mockTask.id]: mockTask },
          taskIds: [mockTask.id],
        });
        useUIStore.setState({
          selectedTaskId: mockTask.id,
          detailPanelOpen: true,
        });
      });

      renderWithProviders(<MainLayout />);

      await waitFor(() => {
        expect(screen.getByTestId('detail-panel')).toBeInTheDocument();
      });
    });

    it('does not render DetailPanel when task is selected but panel is closed', () => {
      const mockTask = createMockTask({ id: 'test-task-2' });

      act(() => {
        useTaskStore.setState({
          tasks: { [mockTask.id]: mockTask },
          taskIds: [mockTask.id],
        });
        useUIStore.setState({
          selectedTaskId: mockTask.id,
          detailPanelOpen: false, // Panel is closed
        });
      });

      renderWithProviders(<MainLayout />);

      expect(screen.queryByTestId('detail-panel')).not.toBeInTheDocument();
    });
  });

  describe('mobile behavior', () => {
    beforeEach(() => {
      mockMatchMedia({ isDesktop: false, isTablet: false, isMobile: true });
    });

    it('hides sidebar on mobile', () => {
      renderWithProviders(<MainLayout />);

      // Sidebar should not be visible on mobile
      // The Sidebar component itself returns null on mobile
      // So we check that there's no nav element with sidebar content
      const navElements = screen.queryAllByRole('navigation');

      // Should still have the mobile sidebar component in the DOM (for overlay)
      // but the main sidebar returns null
      expect(navElements.length).toBeLessThanOrEqual(1);
    });

    it('shows mobile menu button in header on mobile', () => {
      renderWithProviders(<MainLayout />);

      expect(screen.getByTestId('mobile-menu-button')).toBeInTheDocument();
    });
  });

  describe('view routing', () => {
    it('renders correct view when view store changes', async () => {
      const { rerender } = renderWithProviders(<MainLayout />);

      // Initially inbox
      await waitFor(() => {
        expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
      });

      // Change to today view
      act(() => {
        useViewStore.setState({ currentView: 'today' });
      });

      rerender(<MainLayout />);

      await waitFor(() => {
        expect(screen.getByTestId('today-view')).toBeInTheDocument();
      });
    });

    it('default view is inbox on fresh load', async () => {
      // Fresh state
      resetStores();

      renderWithProviders(<MainLayout />);

      // Should show inbox by default
      await waitFor(() => {
        expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
      });

      // Verify store state
      expect(useViewStore.getState().currentView).toBe('inbox');
    });
  });
});
