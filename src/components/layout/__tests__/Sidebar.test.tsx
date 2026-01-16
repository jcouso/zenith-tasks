// src/components/layout/__tests__/Sidebar.test.tsx

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sidebar } from '../Sidebar';
import { SidebarNavItem } from '../SidebarNavItem';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import { VIEW_META, SIDEBAR_NAV_ORDER } from '@/config/viewRegistry';
import type { Task, TaskStatus } from '@/types';

// Mock matchMedia for consistent testing
function mockMatchMedia(options: { isDesktop?: boolean; isTablet?: boolean; isMobile?: boolean }) {
  // isMobile is implicit when both isDesktop and isTablet are false
  const { isDesktop = true, isTablet = false, isMobile: _isMobile = false } = options;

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
  });

  useViewStore.setState({
    currentView: 'inbox',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
  });

  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('Sidebar', () => {
  beforeEach(() => {
    resetStores();
    mockMatchMedia({ isDesktop: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders with all navigation items', () => {
      render(<Sidebar />);

      // Check all nav items are rendered
      SIDEBAR_NAV_ORDER.forEach((viewId) => {
        const meta = VIEW_META[viewId];
        expect(
          screen.getByRole('button', { name: new RegExp(meta.label, 'i') })
        ).toBeInTheDocument();
      });
    });

    it('renders navigation with correct aria attributes', () => {
      render(<Sidebar />);

      const nav = screen.getByRole('navigation', { name: /main navigation/i });
      expect(nav).toBeInTheDocument();
    });

    it('renders TaskFlow logo in expanded mode', () => {
      render(<Sidebar />);

      expect(screen.getByText('TaskFlow')).toBeInTheDocument();
    });

    it('renders collapse toggle button', () => {
      render(<Sidebar />);

      expect(screen.getByRole('button', { name: /collapse sidebar/i })).toBeInTheDocument();
    });
  });

  describe('view counts', () => {
    it('displays correct view counts from store', () => {
      // Set up tasks in different views
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox' }),
        'task-2': createMockTask({ id: 'task-2', status: 'inbox' }),
        'task-3': createMockTask({ id: 'task-3', status: 'today' }),
        'task-4': createMockTask({ id: 'task-4', status: 'someday' }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<Sidebar />);

      // Look for the inbox count badge
      const inboxItem = screen.getByRole('button', { name: /inbox/i });
      expect(within(inboxItem).getByText('2')).toBeInTheDocument();

      // Look for today count
      const todayItem = screen.getByRole('button', { name: /today/i });
      expect(within(todayItem).getByText('1')).toBeInTheDocument();

      // Look for someday count
      const somedayItem = screen.getByRole('button', { name: /someday/i });
      expect(within(somedayItem).getByText('1')).toBeInTheDocument();
    });

    it('displays zero when no tasks', () => {
      render(<Sidebar />);

      // Inbox should show 0
      const inboxItem = screen.getByRole('button', { name: /inbox/i });
      expect(within(inboxItem).getByText('0')).toBeInTheDocument();
    });

    it('displays large numbers correctly with 99+ cap', () => {
      // Create 100 tasks in inbox
      const tasks: Record<string, Task> = {};
      const taskIds: string[] = [];

      for (let i = 0; i < 100; i++) {
        const id = `task-${String(i)}`;
        tasks[id] = createMockTask({ id, status: 'inbox', order: i });
        taskIds.push(id);
      }

      useTaskStore.setState({
        tasks,
        taskIds,
        isHydrated: true,
      });

      render(<Sidebar />);

      const inboxItem = screen.getByRole('button', { name: /inbox/i });
      expect(within(inboxItem).getByText('99+')).toBeInTheDocument();
    });
  });

  describe('collapse behavior', () => {
    it('collapses when toggle button clicked', async () => {
      const user = userEvent.setup();
      render(<Sidebar />);

      const collapseBtn = screen.getByRole('button', { name: /collapse sidebar/i });
      await user.click(collapseBtn);

      // Verify store was updated
      expect(useUIStore.getState().sidebarCollapsed).toBe(true);
    });

    it('expands when collapsed and toggle clicked', async () => {
      // Start collapsed
      useUIStore.setState({ sidebarCollapsed: true });

      const user = userEvent.setup();
      render(<Sidebar />);

      const expandBtn = screen.getByRole('button', { name: /expand sidebar/i });
      await user.click(expandBtn);

      expect(useUIStore.getState().sidebarCollapsed).toBe(false);
    });

    it('has correct width when expanded', () => {
      render(<Sidebar />);

      const nav = screen.getByRole('navigation');
      expect(nav).toHaveClass('w-60');
    });

    it('has correct width when collapsed', () => {
      useUIStore.setState({ sidebarCollapsed: true });
      render(<Sidebar />);

      const nav = screen.getByRole('navigation');
      expect(nav).toHaveClass('w-[60px]');
    });
  });

  describe('active view highlighting', () => {
    it('highlights the current view with aria-current', () => {
      useViewStore.setState({ currentView: 'today' });
      render(<Sidebar />);

      const todayItem = screen.getByRole('button', { name: /today/i });
      expect(todayItem).toHaveAttribute('aria-current', 'page');
    });

    it('other views do not have aria-current', () => {
      useViewStore.setState({ currentView: 'today' });
      render(<Sidebar />);

      const inboxItem = screen.getByRole('button', { name: /inbox/i });
      expect(inboxItem).not.toHaveAttribute('aria-current');
    });
  });

  describe('navigation', () => {
    it('clicking nav item changes currentView', async () => {
      const user = userEvent.setup();
      render(<Sidebar />);

      const todayItem = screen.getByRole('button', { name: /today/i });
      await user.click(todayItem);

      expect(useViewStore.getState().currentView).toBe('today');
    });

    it('clicking different nav items updates view correctly', async () => {
      const user = userEvent.setup();
      render(<Sidebar />);

      // Click through multiple views
      await user.click(screen.getByRole('button', { name: /upcoming/i }));
      expect(useViewStore.getState().currentView).toBe('upcoming');

      await user.click(screen.getByRole('button', { name: /projects/i }));
      expect(useViewStore.getState().currentView).toBe('projects');

      await user.click(screen.getByRole('button', { name: /completed/i }));
      expect(useViewStore.getState().currentView).toBe('completed');
    });
  });

  describe('responsive behavior', () => {
    it('returns null on mobile (hidden mode)', () => {
      // Reset mocks first, then set mobile viewport
      vi.restoreAllMocks();
      mockMatchMedia({ isMobile: true, isDesktop: false, isTablet: false });
      resetStores();

      const { container } = render(<Sidebar />);

      // Should not render anything on mobile
      expect(container.querySelector('nav')).toBeNull();
    });

    it('renders on tablet', () => {
      vi.restoreAllMocks();
      mockMatchMedia({ isTablet: true, isDesktop: false, isMobile: false });
      resetStores();

      render(<Sidebar />);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('renders on desktop', () => {
      vi.restoreAllMocks();
      mockMatchMedia({ isDesktop: true, isTablet: false, isMobile: false });
      resetStores();

      render(<Sidebar />);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });
  });
});

describe('SidebarNavItem', () => {
  beforeEach(() => {
    resetStores();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rendering', () => {
    it('renders with correct label', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: /inbox/i })).toBeInTheDocument();
    });

    it('renders icon always', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('collapsed mode', () => {
    it('hides labels when collapsed', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={true}
          count={5}
          onClick={vi.fn()}
        />
      );

      const label = screen.getByText('Inbox');
      // When collapsed, label should be visually hidden (sr-only)
      expect(label).toHaveClass('sr-only');
    });

    it('icons always visible in both states', () => {
      const { rerender } = render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      let button = screen.getByRole('button');
      expect(button.querySelector('svg')).toBeInTheDocument();

      rerender(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={true}
          count={5}
          onClick={vi.fn()}
        />
      );

      button = screen.getByRole('button');
      expect(button.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('active state', () => {
    it('has aria-current when active', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={true}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByRole('button')).toHaveAttribute('aria-current', 'page');
    });

    it('does not have aria-current when not active', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-current');
    });
  });

  describe('count badges', () => {
    it('displays count when provided', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('displays zero count', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={0}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('displays 99+ for counts over 99', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={100}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByText('99+')).toBeInTheDocument();
    });

    it('displays 99+ for counts of 999', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={999}
          onClick={vi.fn()}
        />
      );

      expect(screen.getByText('99+')).toBeInTheDocument();
    });

    it('does not show count badge for views with showCount=false', () => {
      // Projects has showCount: false
      render(
        <SidebarNavItem
          viewId="projects"
          isActive={false}
          isCollapsed={false}
          count={10}
          onClick={vi.fn()}
        />
      );

      // Count should not be displayed
      expect(screen.queryByText('10')).toBeNull();
    });
  });

  describe('interaction', () => {
    it('calls onClick when clicked', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={handleClick}
        />
      );

      await user.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('has focus-visible ring classes', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus-visible:ring-2');
      expect(button).toHaveClass('focus-visible:ring-accent');
    });

    it('is a button element', () => {
      render(
        <SidebarNavItem
          viewId="inbox"
          isActive={false}
          isCollapsed={false}
          count={5}
          onClick={vi.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
    });
  });
});
