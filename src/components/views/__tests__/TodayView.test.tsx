// src/components/views/__tests__/TodayView.test.tsx

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TodayView } from '../TodayView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';

/**
 * Note: TodayView uses TaskList which uses VirtualTaskList internally.
 * In jsdom, virtualized rows may not render because AutoSizer requires
 * actual DOM measurements. Tests focus on:
 * - Header rendering (title, count, overdue badge, description)
 * - Empty state rendering
 * - Container-level behavior
 *
 * For full interaction testing with individual TaskItems,
 * use E2E tests with Playwright.
 */

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? `task-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'today' as TaskStatus,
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

  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('TodayView', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
    // Set a fixed time for consistent test results: Jan 15, 2025, 12:00 PM
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2025, 0, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('header rendering', () => {
    it('renders the today header with correct title', () => {
      render(<TodayView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Today');
    });

    it('renders the description text', () => {
      render(<TodayView />);

      expect(screen.getByText(/focus on what needs to be done today/i)).toBeInTheDocument();
    });

    it('displays task count badge when today tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'inbox', order: 2 }), // Not today
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      // Should show count of 2 (only today tasks)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('does not display count badge when no today tasks', () => {
      render(<TodayView />);

      // No count badge with "tasks" label should be visible
      expect(screen.queryByLabelText(/\d+ tasks/)).not.toBeInTheDocument();
    });
  });

  describe('overdue indicator', () => {
    it('shows overdue badge when tasks are overdue', () => {
      // Create a task that is overdue (due yesterday)
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'inbox', // Will appear because it's overdue
          dueDate: '2025-01-14', // Yesterday relative to mocked time
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      const overdueBadge = screen.getByTestId('today-view-overdue-badge');
      expect(overdueBadge).toBeInTheDocument();
      expect(overdueBadge).toHaveTextContent('1 overdue');
    });

    it('shows correct overdue count for multiple overdue tasks', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'upcoming',
          dueDate: '2025-01-14', // Yesterday
          order: 0,
        }),
        'task-2': createMockTask({
          id: 'task-2',
          status: 'inbox',
          dueDate: '2025-01-13', // 2 days ago
          order: 1,
        }),
        'task-3': createMockTask({
          id: 'task-3',
          status: 'today', // Not overdue, just status today
          dueDate: null,
          order: 2,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      const overdueBadge = screen.getByTestId('today-view-overdue-badge');
      expect(overdueBadge).toHaveTextContent('2 overdue');
    });

    it('updates description when overdue tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'inbox',
          dueDate: '2025-01-14', // Yesterday
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.getByText(/tasks due today plus 1 overdue/i)).toBeInTheDocument();
    });

    it('does not show overdue badge when no overdue tasks', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'today',
          dueDate: '2025-01-15', // Today (mocked time)
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.queryByTestId('today-view-overdue-badge')).not.toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no today tasks exist', () => {
      render(<TodayView />);

      expect(screen.getByTestId('today-view-list-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<TodayView />);

      // Check for the today empty state content (from emptyStateContent.ts)
      expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
    });

    it('shows empty state when tasks exist but none qualify for today', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', dueDate: null, order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'someday', dueDate: null, order: 1 }),
        // Future task
        'task-3': createMockTask({
          id: 'task-3',
          status: 'upcoming',
          dueDate: '2025-01-20',
          order: 2,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.getByTestId('today-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('task list container', () => {
    it('renders task list container when today tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      // Should render listbox (VirtualTaskList container)
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('task list has correct aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', "Today's tasks");
    });
  });

  describe('task inclusion criteria', () => {
    it('includes tasks with status "today"', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.getByLabelText('1 tasks')).toBeInTheDocument();
    });

    it('includes tasks due today', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'inbox', // Not 'today' status but due today
          dueDate: '2025-01-15', // Today (mocked time)
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.getByLabelText('1 tasks')).toBeInTheDocument();
    });

    it('includes overdue tasks', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'inbox',
          dueDate: '2025-01-10', // 5 days ago
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      expect(screen.getByLabelText('1 tasks')).toBeInTheDocument();
    });

    it('excludes done tasks from overdue', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          dueDate: '2025-01-10', // Would be overdue if not done
          completedAt: '2025-01-11T10:00:00Z',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      // Empty state should show since done tasks are excluded
      expect(screen.getByTestId('today-view-list-empty')).toBeInTheDocument();
    });

    it('excludes archived tasks from overdue', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'archived',
          dueDate: '2025-01-10', // Would be overdue if not archived
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      // Empty state should show since archived tasks are excluded
      expect(screen.getByTestId('today-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<TodayView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Today');
    });

    it('renders with correct data-testid', () => {
      render(<TodayView />);

      expect(screen.getByTestId('today-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<TodayView data-testid="custom-today" />);

      expect(screen.getByTestId('custom-today')).toBeInTheDocument();
    });

    it('overdue badge has proper aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'inbox',
          dueDate: '2025-01-14',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TodayView />);

      const overdueBadge = screen.getByTestId('today-view-overdue-badge');
      expect(overdueBadge).toHaveAttribute('aria-label', '1 overdue');
    });
  });

  describe('updates', () => {
    it('updates count when today tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<TodayView />);

      expect(screen.getByLabelText('1 tasks')).toHaveTextContent('1');

      // Add another today task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<TodayView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when last today task is moved', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<TodayView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Move task out of today
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, status: 'someday', dueDate: null },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<TodayView />);

      // Empty state should show
      expect(screen.getByTestId('today-view-list-empty')).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });
});
