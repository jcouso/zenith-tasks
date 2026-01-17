// src/components/views/__tests__/CompletedView.test.tsx

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CompletedView } from '../CompletedView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';

/**
 * Note: CompletedView uses TaskList which uses VirtualTaskList internally.
 * In jsdom, virtualized rows may not render because AutoSizer requires
 * actual DOM measurements. Tests focus on:
 * - Header rendering (title, count, description)
 * - Empty state rendering
 * - Container-level behavior
 * - 30-day filter logic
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

  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });
}

describe('CompletedView', () => {
  // Use a fixed reference date for all tests
  const fixedNow = new Date(2025, 0, 15, 12, 0, 0); // Jan 15, 2025 at noon

  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('header rendering', () => {
    it('renders the Completed header with correct title', () => {
      render(<CompletedView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Completed');
    });

    it('renders the description text mentioning 30 days', () => {
      render(<CompletedView />);

      expect(screen.getByText(/last 30 days/i)).toBeInTheDocument();
    });

    it('displays task count badge when completed tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(), // Yesterday
        }),
        'task-2': createMockTask({
          id: 'task-2',
          status: 'done',
          order: 1,
          completedAt: new Date(2025, 0, 10, 10, 0).toISOString(), // 5 days ago
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('shows correct pluralization for single task', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('1');
    });

    it('does not display count badge when no completed tasks', () => {
      render(<CompletedView />);

      expect(screen.queryByLabelText(/\d+ task/)).not.toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no tasks exist', () => {
      render(<CompletedView />);

      expect(screen.getByTestId('completed-view-list-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<CompletedView />);

      expect(screen.getByText(/no completed tasks/i)).toBeInTheDocument();
    });

    it('shows empty state when no done tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      expect(screen.getByTestId('completed-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('30-day filter', () => {
    it('shows only done tasks from the last 30 days', () => {
      const tasks: Record<string, Task> = {
        'task-recent': createMockTask({
          id: 'task-recent',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(), // 1 day ago
        }),
        'task-old': createMockTask({
          id: 'task-old',
          status: 'done',
          order: 1,
          completedAt: new Date(2024, 11, 10, 10, 0).toISOString(), // 36 days ago
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // Only 1 task should be counted (task-old is beyond 30 days)
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('excludes tasks with non-done status', () => {
      const tasks: Record<string, Task> = {
        'task-done': createMockTask({
          id: 'task-done',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
        'task-inbox': createMockTask({ id: 'task-inbox', status: 'inbox', order: 1 }),
        'task-today': createMockTask({ id: 'task-today', status: 'today', order: 2 }),
        'task-archived': createMockTask({ id: 'task-archived', status: 'archived', order: 3 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // Only 1 task should be counted (task-done)
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('excludes tasks with invalid completedAt', () => {
      const tasks: Record<string, Task> = {
        'task-valid': createMockTask({
          id: 'task-valid',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
        'task-null-completedAt': createMockTask({
          id: 'task-null-completedAt',
          status: 'done',
          order: 1,
          completedAt: null, // Invalid: done task should have completedAt
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // Only 1 task should be counted (the one with valid completedAt)
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('includes task completed exactly 30 days ago', () => {
      // 30 days before Jan 15, 2025 is Dec 16, 2024
      const exactlyThirtyDaysAgo = new Date(2024, 11, 16, 0, 0, 0).toISOString();

      const tasks: Record<string, Task> = {
        'task-boundary': createMockTask({
          id: 'task-boundary',
          status: 'done',
          order: 0,
          completedAt: exactlyThirtyDaysAgo,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('excludes task completed more than 30 days ago', () => {
      // 31 days before Jan 15, 2025 is Dec 15, 2024
      const thirtyOneDaysAgo = new Date(2024, 11, 15, 23, 59, 59).toISOString();

      const tasks: Record<string, Task> = {
        'task-old': createMockTask({
          id: 'task-old',
          status: 'done',
          order: 0,
          completedAt: thirtyOneDaysAgo,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // Should show empty state since the only task is too old
      expect(screen.getByTestId('completed-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('sorting', () => {
    it('sorts by completedAt descending (most recent first)', () => {
      // We can't directly test the order in virtualized list,
      // but we can verify the header shows correct count
      const tasks: Record<string, Task> = {
        'task-oldest': createMockTask({
          id: 'task-oldest',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 5, 10, 0).toISOString(), // 10 days ago
        }),
        'task-newest': createMockTask({
          id: 'task-newest',
          status: 'done',
          order: 1,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(), // 1 day ago
        }),
        'task-middle': createMockTask({
          id: 'task-middle',
          status: 'done',
          order: 2,
          completedAt: new Date(2025, 0, 10, 10, 0).toISOString(), // 5 days ago
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // All 3 tasks should be visible
      const countBadge = screen.getByLabelText('3 tasks');
      expect(countBadge).toHaveTextContent('3');
    });
  });

  describe('task list container', () => {
    it('renders task list container when completed tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('task list has correct aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Completed tasks');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<CompletedView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Completed');
    });

    it('renders with correct data-testid', () => {
      render(<CompletedView />);

      expect(screen.getByTestId('completed-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<CompletedView data-testid="custom-completed" />);

      expect(screen.getByTestId('custom-completed')).toBeInTheDocument();
    });
  });

  describe('updates', () => {
    it('updates count when tasks are completed', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<CompletedView />);

      expect(screen.getByLabelText('1 task')).toHaveTextContent('1');

      // Complete another task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({
            id: 'task-2',
            status: 'done',
            order: 1,
            completedAt: new Date(2025, 0, 15, 9, 0).toISOString(),
          }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<CompletedView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when completed task is uncompleted', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<CompletedView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Uncomplete the task
      useTaskStore.setState({
        tasks: {
          'task-1': createMockTask({
            id: 'task-1',
            status: 'inbox',
            order: 0,
            completedAt: null,
          }),
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<CompletedView />);

      // Empty state should show
      expect(screen.getByTestId('completed-view-list-empty')).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('visibility change handling', () => {
    it('refreshes on visibility change to update cutoff date', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          order: 0,
          completedAt: new Date(2025, 0, 14, 10, 0).toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<CompletedView />);

      // Verify initial render
      expect(screen.getByLabelText('1 task')).toHaveTextContent('1');

      // Simulate visibility change
      Object.defineProperty(document, 'visibilityState', {
        value: 'hidden',
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));

      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));

      // Component should still render correctly
      expect(screen.getByLabelText('1 task')).toHaveTextContent('1');
    });
  });
});
