// src/components/views/__tests__/TagsView.test.tsx

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TagsView } from '../TagsView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { useViewStore } from '@/stores/viewStore';
import type { Task, TaskStatus, TaskPriority } from '@/types';
import { NO_TAGS_KEY } from '@/utils/tagUtils';

/**
 * Note: TagsView renders tag groups with collapsible sections and multi-tag filtering.
 * Tests focus on:
 * - Header rendering (title, count, description)
 * - Tag selection bar rendering
 * - Empty state rendering
 * - Tag group headers with task count badges
 * - Collapse/expand behavior
 * - Single tag filter functionality
 * - Multi-tag intersection filtering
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
    currentView: 'tags',
    searchQuery: '',
    selectedTags: [],
    selectedProject: null,
    dateRange: null,
    projectsViewFilter: { type: 'all' },
    tagsViewFilter: { type: 'all' },
  });
}

describe('TagsView', () => {
  beforeEach(() => {
    resetStores();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('header rendering', () => {
    it('renders the tags header with correct title', () => {
      render(<TagsView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Tags');
    });

    it('renders description text when empty', () => {
      render(<TagsView />);

      expect(screen.getByText('Tasks organized by tags')).toBeInTheDocument();
    });

    it('displays task count badge when tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['home'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Should show count of 3 (all tasks)
      const countBadge = screen.getByLabelText('3 tasks');
      expect(countBadge).toBeInTheDocument();
      expect(countBadge).toHaveTextContent('3');
    });

    it('shows tag count in description', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['home'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      expect(screen.getByText('2 tasks across 2 tags')).toBeInTheDocument();
    });

    it('uses singular form for single task and tag', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      expect(screen.getByText('1 task across 1 tag')).toBeInTheDocument();
    });
  });

  describe('tag selection bar', () => {
    it('renders tag selection bar with all tags', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work', 'urgent'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['home'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const selectionBar = screen.getByTestId('tags-view-selection-bar');
      expect(selectionBar).toBeInTheDocument();

      // All tags should be visible in the selection bar
      expect(within(selectionBar).getByText('work')).toBeInTheDocument();
      expect(within(selectionBar).getByText('urgent')).toBeInTheDocument();
      expect(within(selectionBar).getByText('home')).toBeInTheDocument();
    });

    it('shows tag counts in selection bar', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['home'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Work tag should show count of 2
      expect(screen.getByText('(2)')).toBeInTheDocument();
      // Home tag should show count of 1
      expect(screen.getByText('(1)')).toBeInTheDocument();
    });

    it('displays empty state message when no tags exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: [], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      expect(screen.getByText(/no tags found/i)).toBeInTheDocument();
    });

    it('shows untagged task count', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: [], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: [], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      expect(screen.getByText(/2 tasks without tags/i)).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('shows empty state when no tasks exist', () => {
      render(<TagsView />);

      expect(screen.getByTestId('tags-view-empty')).toBeInTheDocument();
    });

    it('shows empty state when only archived tasks exist', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          tags: ['work'],
          status: 'archived',
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      expect(screen.getByTestId('tags-view-empty')).toBeInTheDocument();
    });
  });

  describe('tag group rendering', () => {
    it('renders tag name and task count badge', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Tag name should be visible in group header
      const groups = screen.getByTestId('tags-view-groups');
      expect(within(groups).getByText('work')).toBeInTheDocument();

      // Task count badge should show 2
      const countBadge = screen.getByTestId('tags-view-count-work');
      expect(countBadge).toHaveTextContent('2');
    });

    it('renders "No Tags" section for tasks without tags', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: [], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: [], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // "No Tags" label should be visible
      const groups = screen.getByTestId('tags-view-groups');
      expect(within(groups).getByText('No Tags')).toBeInTheDocument();

      // Count should show 2
      const countBadge = screen.getByTestId(`tags-view-count-${NO_TAGS_KEY}`);
      expect(countBadge).toHaveTextContent('2');
    });

    it('groups tasks by normalized tag key (case-insensitive)', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['Work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['WORK'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Should only have one group (all normalized to same key)
      const countBadge = screen.getByTestId('tags-view-count-work');
      expect(countBadge).toHaveTextContent('3');
    });

    it('sorts tags alphabetically with "No Tags" last', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['zebra'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: [], order: 1 }),
        'task-3': createMockTask({ id: 'task-3', tags: ['alpha'], order: 2 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const groups = screen.getByTestId('tags-view-groups');
      const tagHeaders = within(groups).getAllByRole('button', { name: /filter to/i });

      // Should be in order: alpha, zebra, No Tags
      expect(tagHeaders[0]).toHaveTextContent('alpha');
      expect(tagHeaders[1]).toHaveTextContent('zebra');
      expect(tagHeaders[2]).toHaveTextContent('No Tags');
    });

    it('places a task in multiple tag groups', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'Multi-tag task',
          tags: ['work', 'urgent'],
          order: 0,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Expand both groups
      const urgentToggle = screen.getByTestId('tags-view-toggle-urgent');
      const workToggle = screen.getByTestId('tags-view-toggle-work');

      await user.click(urgentToggle);
      await user.click(workToggle);

      // Task should appear in both groups
      const urgentTasks = screen.getByTestId('tags-view-tasks-urgent');
      const workTasks = screen.getByTestId('tags-view-tasks-work');

      expect(within(urgentTasks).getByText('Multi-tag task')).toBeInTheDocument();
      expect(within(workTasks).getByText('Multi-tag task')).toBeInTheDocument();
    });
  });

  describe('collapse/expand toggle', () => {
    it('groups are collapsed by default', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Toggle button should indicate collapsed (aria-expanded=false)
      const toggleButton = screen.getByTestId('tags-view-toggle-work');
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

      // Task content should not be visible
      expect(screen.queryByTestId('tags-view-tasks-work')).not.toBeInTheDocument();
    });

    it('clicking toggle button expands the group', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const toggleButton = screen.getByTestId('tags-view-toggle-work');

      // Click to expand
      await user.click(toggleButton);

      // Should now be expanded
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByTestId('tags-view-tasks-work')).toBeInTheDocument();
    });

    it('clicking toggle button again collapses the group', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const toggleButton = screen.getByTestId('tags-view-toggle-work');

      // Click to expand
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

      // Click to collapse
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByTestId('tags-view-tasks-work')).not.toBeInTheDocument();
    });
  });

  describe('tag selection (single tag)', () => {
    it('clicking tag chip in selection bar toggles selection', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['home'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Click on work tag chip
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      await user.click(workChip);

      // Tag should be selected (aria-pressed=true)
      expect(workChip).toHaveAttribute('aria-pressed', 'true');
    });

    it('selecting a tag filters to show only matching tasks', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'Work Task',
          tags: ['work'],
          order: 0,
        }),
        'task-2': createMockTask({
          id: 'task-2',
          title: 'Home Task',
          tags: ['home'],
          order: 1,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Click on work tag chip
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      await user.click(workChip);

      // Should show filtered tasks list
      const filteredList = screen.getByTestId('tags-view-filtered-tasks');
      expect(filteredList).toBeInTheDocument();

      // Should contain only work task
      expect(within(filteredList).getByText('Work Task')).toBeInTheDocument();
      expect(within(filteredList).queryByText('Home Task')).not.toBeInTheDocument();
    });
  });

  describe('multi-tag intersection filtering', () => {
    it('selecting multiple tags filters using AND logic', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'Work and Urgent',
          tags: ['work', 'urgent'],
          order: 0,
        }),
        'task-2': createMockTask({
          id: 'task-2',
          title: 'Just Work',
          tags: ['work'],
          order: 1,
        }),
        'task-3': createMockTask({
          id: 'task-3',
          title: 'Just Urgent',
          tags: ['urgent'],
          order: 2,
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Select both work and urgent tags
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      const urgentChip = screen.getByTestId('tags-view-selection-bar-tag-urgent');

      await user.click(workChip);
      await user.click(urgentChip);

      // Should show only task with BOTH tags
      const filteredList = screen.getByTestId('tags-view-filtered-tasks');
      expect(within(filteredList).getByText('Work and Urgent')).toBeInTheDocument();
      expect(within(filteredList).queryByText('Just Work')).not.toBeInTheDocument();
      expect(within(filteredList).queryByText('Just Urgent')).not.toBeInTheDocument();
    });

    it('shows empty state when no tasks match all selected tags', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['home'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Select both work and home tags (no task has both)
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      const homeChip = screen.getByTestId('tags-view-selection-bar-tag-home');

      await user.click(workChip);
      await user.click(homeChip);

      // Should show empty filtered state
      expect(screen.getByTestId('tags-view-empty-filtered')).toBeInTheDocument();
      expect(screen.getByText(/no tasks match all selected tags/i)).toBeInTheDocument();
    });

    it('shows clear selection button when tags are selected', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Select work tag
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      await user.click(workChip);

      // Clear button should appear
      const clearButton = screen.getByTestId('tags-view-selection-bar-clear');
      expect(clearButton).toBeInTheDocument();
      expect(clearButton).toHaveTextContent(/clear selection/i);
    });

    it('clicking clear selection returns to grouped view', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
        'task-2': createMockTask({ id: 'task-2', tags: ['home'], order: 1 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Select work tag
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      await user.click(workChip);

      // Click clear button
      const clearButton = screen.getByTestId('tags-view-selection-bar-clear');
      await user.click(clearButton);

      // Should return to grouped view
      expect(screen.getByTestId('tags-view-groups')).toBeInTheDocument();
      expect(screen.queryByTestId('tags-view-filtered-tasks')).not.toBeInTheDocument();
    });
  });

  describe('keyboard accessibility', () => {
    it('toggle button has correct aria-expanded attribute', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const toggleButton = screen.getByTestId('tags-view-toggle-work');
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('toggle button has correct aria-controls attribute', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const toggleButton = screen.getByTestId('tags-view-toggle-work');
      expect(toggleButton).toHaveAttribute('aria-controls');
    });

    it('toggle button can be activated with Enter key', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const toggleButton = screen.getByTestId('tags-view-toggle-work');
      toggleButton.focus();

      await user.keyboard('{Enter}');

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('tag chip has correct aria-pressed attribute', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const tagChip = screen.getByTestId('tags-view-selection-bar-tag-work');

      // Initially not pressed
      expect(tagChip).toHaveAttribute('aria-pressed', 'false');

      // Click to select
      await user.click(tagChip);

      // Should now be pressed
      expect(tagChip).toHaveAttribute('aria-pressed', 'true');
    });

    it('tag selection bar has listbox role', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const listbox = screen.getByRole('listbox', { name: /tag filters/i });
      expect(listbox).toBeInTheDocument();
    });
  });

  describe('excludes archived tasks', () => {
    it('excludes archived tasks from tag extraction', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['active-tag'], status: 'inbox' }),
        'task-2': createMockTask({ id: 'task-2', tags: ['archived-tag'], status: 'archived' }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Should only show active tag
      expect(screen.getByTestId('tags-view-selection-bar-tag-active-tag')).toBeInTheDocument();
      expect(
        screen.queryByTestId('tags-view-selection-bar-tag-archived-tag')
      ).not.toBeInTheDocument();
    });

    it('excludes archived tasks from filtering results', async () => {
      const user = userEvent.setup();

      const tasks: Record<string, Task> = {
        'task-1': createMockTask({
          id: 'task-1',
          title: 'Active Work',
          tags: ['work'],
          status: 'inbox',
        }),
        'task-2': createMockTask({
          id: 'task-2',
          title: 'Archived Work',
          tags: ['work'],
          status: 'archived',
        }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      // Select work tag
      const workChip = screen.getByTestId('tags-view-selection-bar-tag-work');
      await user.click(workChip);

      // Should only show active task
      const filteredList = screen.getByTestId('tags-view-filtered-tasks');
      expect(within(filteredList).getByText('Active Work')).toBeInTheDocument();
      expect(within(filteredList).queryByText('Archived Work')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has proper heading structure', () => {
      render(<TagsView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Tags');
    });

    it('renders with correct data-testid', () => {
      render(<TagsView />);

      expect(screen.getByTestId('tags-view')).toBeInTheDocument();
    });

    it('renders with custom data-testid when provided', () => {
      render(<TagsView data-testid="custom-tags" />);

      expect(screen.getByTestId('custom-tags')).toBeInTheDocument();
    });

    it('tag groups have proper aria-label region', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      render(<TagsView />);

      const region = screen.getByRole('region', { name: 'Tag groups' });
      expect(region).toBeInTheDocument();
    });
  });

  describe('updates', () => {
    it('updates count when tasks are added', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<TagsView />);

      expect(screen.getByTestId('tags-view-count-work')).toHaveTextContent('1');

      // Add another task with same tag
      useTaskStore.setState({
        tasks: {
          ...tasks,
          'task-2': createMockTask({ id: 'task-2', tags: ['work'], order: 1 }),
        },
        taskIds: ['task-1', 'task-2'],
        isHydrated: true,
      });

      rerender(<TagsView />);

      expect(screen.getByTestId('tags-view-count-work')).toHaveTextContent('2');
    });

    it('shows empty state when last task is removed', () => {
      const tasks: Record<string, Task> = {
        'task-1': createMockTask({ id: 'task-1', tags: ['work'], order: 0 }),
      };

      useTaskStore.setState({
        tasks,
        taskIds: Object.keys(tasks),
        isHydrated: true,
      });

      const { rerender } = render(<TagsView />);

      // Remove all tasks
      useTaskStore.setState({
        tasks: {},
        taskIds: [],
        isHydrated: true,
      });

      rerender(<TagsView />);

      expect(screen.getByTestId('tags-view-empty')).toBeInTheDocument();
    });
  });
});
