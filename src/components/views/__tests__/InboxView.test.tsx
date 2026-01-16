// src/components/views/__tests__/InboxView.test.tsx

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InboxView } from '../InboxView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import type { Task, TaskStatus } from '@/types';

/**
 * Note: InboxView uses TaskList which uses VirtualTaskList internally.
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

describe('InboxView', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
  });

  describe('header rendering', () => {
    it('renders the inbox header with correct title', () => {
      render(<InboxView />);

      // Use getByRole with level to get only the h1
      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Inbox');
    });

    it('renders the description text', () => {
      render(<InboxView />);

      expect(screen.getByText(/tasks to process and organize/i)).toBeInTheDocument();
    });

    it('displays task count badge when inbox tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'inbox', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'today', order: 2 }), // Not inbox
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<InboxView />);

      // Should show count of 2 (only inbox tasks)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('2');
    });

    it('does not display count badge when no inbox tasks', () => {
      render(<InboxView />);

      // No count badge with "tasks" label should be visible
      expect(screen.queryByLabelText(/\d+ tasks/)).not.toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no inbox tasks exist', () => {
      render(<InboxView />);

      expect(screen.getByTestId('inbox-view-list-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<InboxView />);

      // Check for the inbox empty state content
      expect(screen.getByText(/inbox is empty/i)).toBeInTheDocument();
    });

    it('shows empty state when tasks exist but none are inbox', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'today', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'someday', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<InboxView />);

      expect(screen.getByTestId('inbox-view-list-empty')).toBeInTheDocument();
    });
  });

  describe('task list container', () => {
    it('renders task list container when inbox tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<InboxView />);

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

      render(<InboxView />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Inbox tasks');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<InboxView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Inbox');
    });

    it('renders with correct data-testid', () => {
      render(<InboxView />);

      expect(screen.getByTestId('inbox-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<InboxView data-testid="custom-inbox" />);

      expect(screen.getByTestId('custom-inbox')).toBeInTheDocument();
    });
  });

  describe('filtering', () => {
    it('only includes tasks with inbox status in the count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', status: 'today', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', status: 'inbox', order: 2 }),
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

      render(<InboxView />);

      // Should show count of 2 (only inbox tasks)
      const countBadge = screen.getByLabelText('2 tasks');
      expect(countBadge).toHaveTextContent('2');
    });
  });

  describe('updates', () => {
    it('updates count when inbox tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<InboxView />);

      expect(screen.getByLabelText('1 tasks')).toHaveTextContent('1');

      // Add another inbox task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', status: 'inbox', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<InboxView />);

      expect(screen.getByLabelText('2 tasks')).toHaveTextContent('2');
    });

    it('shows empty state when last inbox task is moved', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', status: 'inbox', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<InboxView />);

      // Initially has the task list
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Move task out of inbox
      useTaskStore.setState({
        tasks: {
          'task-1': { ...tasks['task-1']!, status: 'today' },
        },
        taskIds: ['task-1'],
        isHydrated: true,
      });

      rerender(<InboxView />);

      // Empty state should show
      expect(screen.getByTestId('inbox-view-list-empty')).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });
});
