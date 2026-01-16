// src/components/views/__tests__/AllTasksView.test.tsx

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AllTasksView } from '../AllTasksView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';

/**
 * Note: AllTasksView uses TaskList which uses VirtualTaskList internally.
 * In jsdom, virtualized rows may not render because AutoSizer requires
 * actual DOM measurements. Tests focus on:
 * - Header rendering (title, count, description)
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

describe('AllTasksView', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
  });

  describe('header rendering', () => {
    it('renders the All Tasks header with correct title', () => {
      render(<AllTasksView />);

      // Use getByRole with level to get only the h1
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('All Tasks');
    });

    it('renders the description text', () => {
      render(<AllTasksView />);

      expect(screen.getByText(/everything except archived/i)).toBeInTheDocument();
    });

    it('displays task count badge when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'archived', order: 2 }), // Excluded
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      // Should show count of 2 (excludes archived)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('does not display count badge when no tasks', () => {
      render(<AllTasksView />);

      // No count badge with "tasks" label should be visible
      expect(screen.queryByLabelText(/\d+ tasks/)).not.toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no tasks exist', () => {
      render(<AllTasksView />);

      expect(screen.getByTestId('all-tasks-view-list-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<AllTasksView />);

      // Check for the 'all' empty state content
      expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
    });

    it('shows empty state when all tasks are archived', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'archived', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'archived', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      expect(screen.getByTestId('all-tasks-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('task list container', () => {
    it('renders task list container when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      // Should render listbox (VirtualTaskList container)
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('task list has correct aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'All tasks');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<AllTasksView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('All Tasks');
    });

    it('renders with correct data-testid', () => {
      render(<AllTasksView />);

      expect(screen.getByTestId('all-tasks-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<AllTasksView data-testid="custom-all-tasks" />);

      expect(screen.getByTestId('custom-all-tasks')).toBeInTheDocument();
    });
  });

  describe('filtering', () => {
    it('includes all active statuses (inbox, today, upcoming, someday, done) in count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'upcoming', order: 2 }),
        'task-4': createMockTask({ id: 'task-4', status: 'someday', order: 3 }),
        'task-5': createMockTask({
          id: 'task-5',
          status: 'done',
          order: 4,
          completedAt: new Date().toISOString(),
        }),
        'task-6': createMockTask({ id: 'task-6', status: 'archived', order: 5 }), // Excluded
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      // Should show count of 5 (excludes only archived)
      const countBadge = screen.getByLabelText('5 tasks');
      expect(countBadge).toHaveTextContent('5');
    });

    it('excludes only archived tasks', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'archived', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'archived', order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<AllTasksView />);

      // Should show count of 1 (only task-1 is not archived)
      const countBadge = screen.getByLabelText('1 tasks');
      expect(countBadge).toHaveTextContent('1');
    });
  });

  describe('updates', () => {
    it('updates count when tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<AllTasksView />);

      expect(screen.getByLabelText('1 tasks')).toHaveTextContent('1');

      // Add another task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<AllTasksView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when task is archived', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<AllTasksView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Archive the task
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, status: 'archived' },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<AllTasksView />);

      // Empty state should show
      expect(screen.getByTestId('all-tasks-view-list-empty')).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('preserves task when status changes between active statuses', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<AllTasksView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Change to today status
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, status: 'today' },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<AllTasksView />);

      // Task list should still be present (only archived is excluded)
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
  });
});
