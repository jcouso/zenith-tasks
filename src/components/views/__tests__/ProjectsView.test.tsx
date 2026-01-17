// src/components/views/__tests__/ProjectsView.test.tsx

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectsView } from '../ProjectsView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import type { Task, TaskStatus, TaskPriority } from '@/types';
import { UNASSIGNED_PROJECT_KEY } from '@/utils/projectUtils';

/**
 * Note: ProjectsView renders project groups with collapsible sections.
 * Tests focus on:
 * - Header rendering (title, count, description)
 * - Empty state rendering
 * - Project group headers with task count badges
 * - Collapse/expand behavior
 * - Filter functionality
 * - Keyboard accessibility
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

  useViewStore.setState({
    currentView: 'projects',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
    projectsViewFilter: { type: 'all' },
  });
}

describe('ProjectsView', () => {
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('header rendering', () => {
    it('renders the projects header with correct title', () => {
      render(<ProjectsView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Projects');
    });

    it('renders description text when empty', () => {
      render(<ProjectsView />);

      expect(screen.getByText('Tasks organized by project')).toBeInTheDocument();
    });

    it('displays task count badge when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project A', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', project: 'Project B', order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Should show count of 3 (all tasks)
      const countBadge = screen.getByLabelText('3 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('3');
    });

    it('shows project count in description', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project B', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      expect(screen.getByText('2 tasks across 2 projects')).toBeInTheDocument();
    });

    it('uses singular form for single task and project', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      expect(screen.getByText('1 task across 1 project')).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no tasks exist', () => {
      render(<ProjectsView />);

      expect(screen.getByTestId('projects-view-empty')).toBeInTheDocument();
    });

    it('shows correct empty state message', () => {
      render(<ProjectsView />);

      expect(screen.getByText(/no projects/i)).toBeInTheDocument();
    });

    it('shows empty state when only archived tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          project: 'Project A',
          status: 'archived',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      expect(screen.getByTestId('projects-view-empty')).toBeInTheDocument();
    });
  });

  describe('project group rendering', () => {
    it('renders project name and task count badge', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'My Project', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'My Project', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Project name should be visible
      expect(screen.getByText('My Project')).toBeInTheDocument();

      // Task count badge should show 2
      const countBadge = screen.getByTestId('projects-view-count-my project');
      expect(countBadge).toHaveTextContent('2');
    });

    it('renders "No Project" section for tasks without project', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: null, order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: '', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', project: '   ', order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // "No Project" label should be visible
      expect(screen.getByText('No Project')).toBeInTheDocument();

      // Count should show 3
      const countBadge = screen.getByTestId(`projects-view-count-${UNASSIGNED_PROJECT_KEY}`);
      expect(countBadge).toHaveTextContent('3');
    });

    it('groups tasks by normalized project key', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'My Project', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'my project', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', project: '  My Project  ', order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Should only have one group (all normalized to same key)
      const countBadge = screen.getByTestId('projects-view-count-my project');
      expect(countBadge).toHaveTextContent('3');
    });

    it('sorts projects alphabetically with "No Project" last', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Zebra', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: null, order: 1 }),
        'task-3': createMockTask({ id: 'task-3', project: 'Alpha', order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const groups = screen.getByTestId('projects-view-groups');
      const projectHeaders = within(groups).getAllByRole('button', { name: /filter to/i });

      // Should be in order: Alpha, Zebra, No Project
      expect(projectHeaders[0]).toHaveTextContent('Alpha');
      expect(projectHeaders[1]).toHaveTextContent('Zebra');
      expect(projectHeaders[2]).toHaveTextContent('No Project');
    });
  });

  describe('collapse/expand toggle', () => {
    it('groups are collapsed by default', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Toggle button should indicate collapsed (aria-expanded=false)
      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

      // Task content should not be visible
      expect(screen.queryByTestId('projects-view-tasks-project a')).not.toBeInTheDocument();
    });

    it('clicking toggle button expands the group', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');

      // Click to expand
      await user.click(toggleButton);

      // Should now be expanded
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('projects-view-tasks-project a')).toBeInTheDocument();
    });

    it('clicking toggle button again collapses the group', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');

      // Click to expand
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

      // Click to collapse
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByTestId('projects-view-tasks-project a')).not.toBeInTheDocument();
    });

    it('renders all tasks when group is expanded', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'First Task',
          project: 'Project A',
          order: 0,
        }),
        'task-2': createMockTask({
          id: 'task-2',
          title: 'Second Task',
          project: 'Project A',
          order: 1,
        }),
        'task-3': createMockTask({
          id: 'task-3',
          title: 'Third Task',
          project: 'Project A',
          order: 2,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Expand the group
      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      await user.click(toggleButton);

      // All tasks should be visible
      expect(screen.getByText('First Task')).toBeInTheDocument();
      expect(screen.getByText('Second Task')).toBeInTheDocument();
      expect(screen.getByText('Third Task')).toBeInTheDocument();
    });

    it('hides tasks when group is collapsed', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'First Task',
          project: 'Project A',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Expand first
      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      await user.click(toggleButton);
      expect(screen.getByText('First Task')).toBeInTheDocument();

      // Collapse
      await user.click(toggleButton);
      expect(screen.queryByText('First Task')).not.toBeInTheDocument();
    });
  });

  describe('filter functionality', () => {
    it('clicking project name triggers filter', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project B', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Click on Project A filter button
      const filterButton = screen.getByTestId('projects-view-filter-project a');
      await user.click(filterButton);

      // Filter indicator should appear with the filter indicator containing "Project A"
      const filterIndicator = screen.getByTestId('projects-view-filter-indicator');
      expect(filterIndicator).toBeInTheDocument();
      expect(within(filterIndicator).getByText('Project A')).toBeInTheDocument();
    });

    it('filter shows only the selected project', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project B', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Filter to Project A
      const filterButton = screen.getByTestId('projects-view-filter-project a');
      await user.click(filterButton);

      // Only Project A should be visible
      expect(screen.queryByTestId('projects-view-project-project b')).not.toBeInTheDocument();
      expect(screen.getByTestId('projects-view-project-project a')).toBeInTheDocument();
    });

    it('clicking "No Project" filter shows unassigned tasks', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: null, order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Filter to No Project
      const filterButton = screen.getByTestId(`projects-view-filter-${UNASSIGNED_PROJECT_KEY}`);
      await user.click(filterButton);

      // Only unassigned group should be visible
      expect(screen.queryByTestId('projects-view-project-project a')).not.toBeInTheDocument();
      expect(
        screen.getByTestId(`projects-view-project-${UNASSIGNED_PROJECT_KEY}`)
      ).toBeInTheDocument();
    });

    it('clear filter button removes filter', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project B', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Filter to Project A
      const filterButton = screen.getByTestId('projects-view-filter-project a');
      await user.click(filterButton);

      // Click clear filter
      const clearButton = screen.getByTestId('projects-view-clear-filter');
      await user.click(clearButton);

      // Filter indicator should be gone
      expect(screen.queryByTestId('projects-view-filter-indicator')).not.toBeInTheDocument();

      // Both projects should be visible again
      expect(screen.getByTestId('projects-view-project-project a')).toBeInTheDocument();
      expect(screen.getByTestId('projects-view-project-project b')).toBeInTheDocument();
    });
  });

  describe('keyboard accessibility', () => {
    it('toggle button has correct aria-expanded attribute', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('toggle button has correct aria-controls attribute', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      expect(toggleButton).toHaveAttribute('aria-controls');
    });

    it('toggle button can be activated with Enter key', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      toggleButton.focus();

      await user.keyboard('{Enter}');

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('toggle button can be activated with Space key', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      toggleButton.focus();

      await user.keyboard(' ');

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('filter button has correct aria-label', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const filterButton = screen.getByTestId('projects-view-filter-project a');
      expect(filterButton).toHaveAttribute('aria-label', 'Filter to Project A');
    });
  });

  describe('empty task list in project', () => {
    it('handles a project with no tasks gracefully after filter applied', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<ProjectsView />);

      // Expand the group
      const toggleButton = screen.getByTestId('projects-view-toggle-project a');
      await user.click(toggleButton);

      // Remove the task
      useTaskStore.setState({
        tasks: {},
        taskIds: [],
        isHydrated: true,
      });

      rerender(<ProjectsView />);

      // Empty state should show
      expect(screen.getByTestId('projects-view-empty')).toBeInTheDocument();
    });
  });

  describe('task count accuracy', () => {
    it('shows accurate count per project', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project A', order: 1 }),
        'task-3': createMockTask({ id: 'task-3', project: 'Project B', order: 2 }),
        'task-4': createMockTask({ id: 'task-4', project: null, order: 3 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      expect(screen.getByTestId('projects-view-count-project a')).toHaveTextContent('2');
      expect(screen.getByTestId('projects-view-count-project b')).toHaveTextContent('1');
      expect(screen.getByTestId(`projects-view-count-${UNASSIGNED_PROJECT_KEY}`)).toHaveTextContent(
        '1'
      );
    });

    it('excludes archived tasks from count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({
          id: 'task-2',
          project: 'Project A',
          status: 'archived',
          order: 1,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Should only count non-archived task
      expect(screen.getByTestId('projects-view-count-project a')).toHaveTextContent('1');
    });
  });

  describe('collapse state persistence', () => {
    it('collapse state persists across filter changes', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
        'task-2': createMockTask({ id: 'task-2', project: 'Project B', order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      // Expand Project A
      const toggleA = screen.getByTestId('projects-view-toggle-project a');
      await user.click(toggleA);
      expect(toggleA).toHaveAttribute('aria-expanded', 'true');

      // Filter to Project A then clear filter
      const filterButton = screen.getByTestId('projects-view-filter-project a');
      await user.click(filterButton);

      const clearButton = screen.getByTestId('projects-view-clear-filter');
      await user.click(clearButton);

      // Project A should still be expanded
      const toggleAAfter = screen.getByTestId('projects-view-toggle-project a');
      expect(toggleAAfter).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<ProjectsView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Projects');
    });

    it('renders with correct data-testid', () => {
      render(<ProjectsView />);

      expect(screen.getByTestId('projects-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<ProjectsView data-testid="custom-projects" />);

      expect(screen.getByTestId('custom-projects')).toBeInTheDocument();
    });

    it('project groups have proper aria-label region', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<ProjectsView />);

      const region = screen.getByRole('region', { name: 'Project groups' });
      expect(region).toBeInTheDocument();
    });
  });

  describe('updates', () => {
    it('updates count when tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<ProjectsView />);

      expect(screen.getByTestId('projects-view-count-project a')).toHaveTextContent('1');

      // Add another task
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', project: 'Project A', order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<ProjectsView />);

      expect(screen.getByTestId('projects-view-count-project a')).toHaveTextContent('2');
    });

    it('shows empty state when last task is removed', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', project: 'Project A', order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<ProjectsView />);

      // Remove all tasks
      useTaskStore.setState({
        tasks: {},
        taskIds: [],
        isHydrated: true,
      });

      rerender(<ProjectsView />);

      expect(screen.getByTestId('projects-view-empty')).toBeInTheDocument();
    });
  });
});
