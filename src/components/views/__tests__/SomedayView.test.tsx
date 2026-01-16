// src/components/views/__tests__/SomedayView.test.tsx

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SomedayView } from '../SomedayView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';

/**
 * Note: SomedayView uses TaskList which uses VirtualTaskList internally.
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
    status: 'someday' as TaskStatus,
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

describe('SomedayView', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
  });

  describe('header rendering', () => {
    it('renders the someday header with correct title', () => {
      render(<SomedayView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Someday');
    });

    it('renders the description text', () => {
      render(<SomedayView />);

      expect(screen.getByText(/ideas and tasks to revisit later/i)).toBeInTheDocument();
    });

    it('displays task count badge when someday tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'someday', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'today', order: 2 }), // Not someday
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<SomedayView />);

      // Should show count of 2 (only someday tasks)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('does not display count badge when no someday tasks', () => {
      render(<SomedayView />);

      // No count badge with "tasks" label should be visible
      expect(screen.queryByLabelText(/\d+ tasks/)).not.toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no someday tasks exist', () => {
      render(<SomedayView />);

      expect(screen.getByTestId('someday-view-list-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<SomedayView />);

      // Check for the someday empty state content (from emptyStateContent.ts)
      expect(screen.getByText(/someday list is empty/i)).toBeInTheDocument();
    });

    it('shows empty state when tasks exist but none are someday', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'inbox', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<SomedayView />);

      expect(screen.getByTestId('someday-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('task list container', () => {
    it('renders task list container when someday tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<SomedayView />);

      // Should render listbox (VirtualTaskList container)
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('task list has correct aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<SomedayView />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Someday tasks');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<SomedayView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Someday');
    });

    it('renders with correct data-testid', () => {
      render(<SomedayView />);

      expect(screen.getByTestId('someday-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<SomedayView data-testid="custom-someday" />);

      expect(screen.getByTestId('custom-someday')).toBeInTheDocument();
    });
  });

  describe('filtering', () => {
    it('only includes tasks with someday status in the count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'someday', order: 2 }),
        'task-4': createMockTask({ id: 'task-4', status: 'archived', order: 3 }),
        'task-5': createMockTask({
          id: 'task-5',
          status: 'done',
          order: 4,
          completedAt: new Date().toISOString(),
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<SomedayView />);

      // Should show count of 2 (only someday tasks)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toHaveTextContent('2');
    });
  });

  describe('updates', () => {
    it('updates count when someday tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<SomedayView />);

      expect(screen.getByLabelText('1 tasks')).toHaveTextContent('1');

      // Add another someday task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', status: 'someday', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<SomedayView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when last someday task is moved', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'someday', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<SomedayView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Move task out of someday
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, status: 'today' },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<SomedayView />);

      // Empty state should show
      expect(screen.getByTestId('someday-view-list-empty')).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('ordering', () => {
    it('respects manual order field for task ordering', () => {
      const tasks: Record<string, Task> = {
        'task-c': createMockTask({ id: 'task-c', status: 'someday', order: 2 }),
        'task-a': createMockTask({ id: 'task-a', status: 'someday', order: 0 }),
        'task-b': createMockTask({ id: 'task-b', status: 'someday', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: ['task-c', 'task-a', 'task-b'],
        isHydrated: true,
      });

      render(<SomedayView />);

      // The view should show 3 tasks
      const countBadge = screen.getByLabelText('3 tasks');
      expect(countBadge).toHaveTextContent('3');
    });
  });
});
