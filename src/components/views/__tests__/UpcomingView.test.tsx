// src/components/views/__tests__/UpcomingView.test.tsx

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UpcomingView } from '../UpcomingView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus, TaskPriority } from '@/types';

/**
 * Note: UpcomingView uses TaskGroup which renders collapsible groups.
 * Tests focus on:
 * - Header rendering (title, count, description)
 * - Empty state rendering
 * - Date group headers
 * - Task grouping behavior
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
    status: 'upcoming' as TaskStatus,
    priority: 'p3' as TaskPriority,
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

describe('UpcomingView', () => {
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
    it('renders the upcoming header with correct title', () => {
      render(<UpcomingView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Upcoming');
    });

    it('renders the description text when empty', () => {
      render(<UpcomingView />);

      // Header description should say "Tasks scheduled for the next 7 days"
      const descriptions = screen.getAllByText(/tasks scheduled for the next 7 days/i);
      expect(descriptions.length).toBeGreaterThan(0);
    });

    it('displays task count badge when upcoming tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-17', order: 1 }),
        'task-3': createMockTask({
          id: 'task-3',
          dueDate: '2025-02-01', // Outside window
          order: 2,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Should show count of 2 (only tasks in 7-day window)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('does not display count badge when no upcoming tasks', () => {
      render(<UpcomingView />);

      // No count badge with "tasks" label should be visible
      expect(screen.queryByLabelText(/\d+ tasks?/)).not.toBeInTheDocument();
    });

    it('updates description when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-17', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      expect(screen.getByText(/2 tasks in the next 7 days/i)).toBeInTheDocument();
    });

    it('shows singular task text when only one task', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
      expect(screen.getByText(/1 task in the next 7 days/i)).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no upcoming tasks exist', () => {
      render(<UpcomingView />);

      expect(screen.getByTestId('upcoming-view-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<UpcomingView />);

      // Check for the upcoming empty state content (from emptyStateContent.ts)
      expect(screen.getByText(/nothing upcoming/i)).toBeInTheDocument();
    });

    it('shows empty state when tasks exist but none in 7-day window', () => {
      const tasks: Record<string, Task> = {
        // Past task
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-10', order: 0 }),
        // Future task outside window
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-02-01', order: 1 }),
        // Task with no due date
        'task-3': createMockTask({ id: 'task-3', dueDate: null, order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      expect(screen.getByTestId('upcoming-view-empty')).toBeInTheDocument();
    });

    it('shows empty state when only archived tasks in window', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'archived',
          dueDate: '2025-01-16',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      expect(screen.getByTestId('upcoming-view-empty')).toBeInTheDocument();
    });

    it('shows empty state when only done tasks in window', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          status: 'done',
          dueDate: '2025-01-16',
          completedAt: '2025-01-14T10:00:00Z',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      expect(screen.getByTestId('upcoming-view-empty')).toBeInTheDocument();
    });
  });

  describe('date group rendering', () => {
    it('renders date groups when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Should show the TaskGroup component
      expect(screen.getByTestId('upcoming-view-groups')).toBeInTheDocument();
    });

    it('displays Today header for tasks due today', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-15', order: 0 }), // Today
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // The TaskGroup should have a "Today" header - may appear multiple times (header + task item due date)
      const todayElements = screen.getAllByText('Today');
      expect(todayElements.length).toBeGreaterThan(0);
    });

    it('displays Tomorrow header for tasks due tomorrow', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }), // Tomorrow
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // May appear multiple times (header + task item due date)
      const tomorrowElements = screen.getAllByText('Tomorrow');
      expect(tomorrowElements.length).toBeGreaterThan(0);
    });

    it('displays day name for dates beyond tomorrow', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-17', order: 0 }), // Friday
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Jan 17, 2025 is a Friday
      expect(screen.getByText('Friday, Jan 17')).toBeInTheDocument();
    });

    it('shows all 7 date group headers when tasks in each day', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-15', order: 0 }), // Today
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-16', order: 1 }), // Tomorrow
        'task-3': createMockTask({ id: 'task-3', dueDate: '2025-01-17', order: 2 }), // Friday
        'task-4': createMockTask({ id: 'task-4', dueDate: '2025-01-18', order: 3 }), // Saturday
        'task-5': createMockTask({ id: 'task-5', dueDate: '2025-01-19', order: 4 }), // Sunday
        'task-6': createMockTask({ id: 'task-6', dueDate: '2025-01-20', order: 5 }), // Monday
        'task-7': createMockTask({ id: 'task-7', dueDate: '2025-01-21', order: 6 }), // Tuesday
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Today and Tomorrow may appear multiple times (header + task item due date)
      expect(screen.getAllByText('Today').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Tomorrow').length).toBeGreaterThan(0);
      expect(screen.getByText('Friday, Jan 17')).toBeInTheDocument();
      expect(screen.getByText('Saturday, Jan 18')).toBeInTheDocument();
      expect(screen.getByText('Sunday, Jan 19')).toBeInTheDocument();
      expect(screen.getByText('Monday, Jan 20')).toBeInTheDocument();
      expect(screen.getByText('Tuesday, Jan 21')).toBeInTheDocument();
    });
  });

  describe('task inclusion criteria', () => {
    it('includes tasks due within 7-day window', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-15', order: 0 }), // Today
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-21', order: 1 }), // Day 6
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toHaveTextContent('2');
    });

    it('excludes archived tasks from count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
        'task-2': createMockTask({
          id: 'task-2',
          status: 'archived',
          dueDate: '2025-01-16',
          order: 1,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Only one task should count
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('excludes done tasks from count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
        'task-2': createMockTask({
          id: 'task-2',
          status: 'done',
          dueDate: '2025-01-16',
          completedAt: '2025-01-14T10:00:00Z',
          order: 1,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Only one task should count
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });

    it('excludes tasks outside 7-day window from count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }), // In window
        'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-22', order: 1 }), // Outside
        'task-3': createMockTask({ id: 'task-3', dueDate: '2025-01-14', order: 2 }), // Past
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // Only one task should count
      const countBadge = screen.getByLabelText('1 task');
      expect(countBadge).toHaveTextContent('1');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<UpcomingView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Upcoming');
    });

    it('renders with correct data-testid', () => {
      render(<UpcomingView />);

      expect(screen.getByTestId('upcoming-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<UpcomingView data-testid="custom-upcoming" />);

      expect(screen.getByTestId('custom-upcoming')).toBeInTheDocument();
    });

    it('task groups have proper aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<UpcomingView />);

      // TaskGroup should have role="list"
      expect(screen.getByRole('list')).toBeInTheDocument();
    });
  });

  describe('updates', () => {
    it('updates count when upcoming tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<UpcomingView />);

      expect(screen.getByLabelText('1 task')).toHaveTextContent('1');

      // Add another task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', dueDate: '2025-01-17', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<UpcomingView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when last upcoming task is moved out', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', dueDate: '2025-01-16', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<UpcomingView />);

      // Initially has tasks
      expect(screen.getByTestId('upcoming-view-groups')).toBeInTheDocument();

      // Move task out of window
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, dueDate: '2025-02-01' },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<UpcomingView />);

      // Empty state should show
      expect(screen.getByTestId('upcoming-view-empty')).toBeInTheDocument();
    });
  });
});
