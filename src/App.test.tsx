import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';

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

describe('App', () => {
  beforeEach(() => {
    resetStores();
    mockMatchMedia({ isDesktop: true });
  });

  it('renders the main layout', () => {
    render(<App />);
    expect(screen.getByTestId('main-layout')).toBeInTheDocument();
  });

  it('renders with sidebar navigation', () => {
    render(<App />);
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
  });

  it('renders the inbox view by default', async () => {
    render(<App />);

    // Wait for lazy-loaded component
    await waitFor(() => {
      expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
    });
  });

  it('verifies cleanup runs between tests by checking DOM is clean', () => {
    render(<App />);
    // MainLayout should only render once
    const layouts = screen.getAllByTestId('main-layout');
    expect(layouts).toHaveLength(1);
  });
});
