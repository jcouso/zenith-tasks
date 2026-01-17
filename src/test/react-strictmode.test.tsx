import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import App from '@/App';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';

// Mock matchMedia for consistent testing
function mockMatchMedia() {
  window.matchMedia = vi.fn((query: string) => {
    const matches = query === '(min-width: 1024px)' || query === '(min-width: 640px)';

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

describe('React 18 StrictMode', () => {
  beforeEach(() => {
    resetStores();
    mockMatchMedia();
  });

  it('StrictMode is available from React 18', () => {
    // Verify StrictMode is exported from React
    expect(StrictMode).toBeDefined();
  });

  it('App renders correctly within StrictMode', () => {
    // This simulates what main.tsx does - rendering App within StrictMode
    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    // MainLayout should be rendered
    expect(screen.getByTestId('main-layout')).toBeInTheDocument();
  });
});
