import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskGroup, buildFlatRows, type TaskGroupData } from './TaskGroup';
import type { Task } from '@/types';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? 'task-1';
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'inbox',
    priority: 'p2',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: '2025-01-10T10:00:00Z',
    updatedAt: '2025-01-10T10:00:00Z',
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Helper to create mock groups
function createMockGroups(): TaskGroupData[] {
  return [
    {
      id: 'today',
      label: 'Today',
      tasks: [
        createMockTask({ id: 'task-1', title: 'Buy groceries' }),
        createMockTask({ id: 'task-2', title: 'Call mom' }),
      ],
    },
    {
      id: 'tomorrow',
      label: 'Tomorrow',
      tasks: [createMockTask({ id: 'task-3', title: 'Meeting with team' })],
    },
    {
      id: 'next-week',
      label: 'Next Week',
      tasks: [
        createMockTask({ id: 'task-4', title: 'Project deadline' }),
        createMockTask({ id: 'task-5', title: 'Review docs' }),
        createMockTask({ id: 'task-6', title: 'Submit report' }),
      ],
    },
  ];
}

describe('TaskGroup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ==========================================================================
  // Rendering Tests
  // ==========================================================================

  describe('core rendering', () => {
    it('renders all groups with headers showing label and count', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      // Check all group headers are rendered
      expect(screen.getByText('Today')).toBeInTheDocument();
      expect(screen.getByText('Tomorrow')).toBeInTheDocument();
      expect(screen.getByText('Next Week')).toBeInTheDocument();

      // Check counts are visible
      expect(screen.getByTestId('task-group-header-today-count')).toHaveTextContent('2');
      expect(screen.getByTestId('task-group-header-tomorrow-count')).toHaveTextContent('1');
      expect(screen.getByTestId('task-group-header-next-week-count')).toHaveTextContent('3');
    });

    it('renders correct task count in each group header', () => {
      const groups: TaskGroupData[] = [
        {
          id: 'small',
          label: 'Small Group',
          tasks: [createMockTask({ id: 't1' })],
        },
        {
          id: 'large',
          label: 'Large Group',
          tasks: Array.from({ length: 10 }, (_, i) => createMockTask({ id: `t${String(i + 10)}` })),
        },
      ];

      render(<TaskGroup groups={groups} />);

      expect(screen.getByTestId('task-group-header-small-count')).toHaveTextContent('1');
      expect(screen.getByTestId('task-group-header-large-count')).toHaveTextContent('10');
    });

    it('derives task count from tasks.length (not separate count field)', () => {
      // This test verifies that the count shown is derived from tasks.length
      // not from a separate count field that could get out of sync
      const groups: TaskGroupData[] = [
        {
          id: 'test',
          label: 'Test Group',
          tasks: [
            createMockTask({ id: 't1' }),
            createMockTask({ id: 't2' }),
            createMockTask({ id: 't3' }),
          ],
        },
      ];

      render(<TaskGroup groups={groups} />);

      // Count should reflect actual tasks.length (3)
      expect(screen.getByTestId('task-group-header-test-count')).toHaveTextContent('3');
    });

    it('renders TaskItem for each task in expanded groups', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      // All tasks should be visible since groups are expanded by default
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
      expect(screen.getByText('Call mom')).toBeInTheDocument();
      expect(screen.getByText('Meeting with team')).toBeInTheDocument();
      expect(screen.getByText('Project deadline')).toBeInTheDocument();
      expect(screen.getByText('Review docs')).toBeInTheDocument();
      expect(screen.getByText('Submit report')).toBeInTheDocument();
    });

    it('renders emptyMessage when groups array is empty', () => {
      render(<TaskGroup groups={[]} emptyMessage="No tasks to display" />);

      expect(screen.getByTestId('task-group-empty')).toBeInTheDocument();
      expect(screen.getByText('No tasks to display')).toBeInTheDocument();
    });

    it('renders default emptyMessage when groups array is empty', () => {
      render(<TaskGroup groups={[]} />);

      expect(screen.getByText('No items')).toBeInTheDocument();
    });

    it('renders emptyGroupMessage for groups with empty task arrays', () => {
      const groups: TaskGroupData[] = [
        {
          id: 'empty-group',
          label: 'Empty Group',
          tasks: [],
        },
        {
          id: 'non-empty',
          label: 'Non-Empty Group',
          tasks: [createMockTask({ id: 't1' })],
        },
      ];

      render(<TaskGroup groups={groups} emptyGroupMessage="This group has no tasks" />);

      // Empty group message should be visible
      expect(screen.getByText('This group has no tasks')).toBeInTheDocument();
      expect(screen.getByTestId('task-group-empty-group-empty-group')).toBeInTheDocument();

      // Non-empty group should show its task
      expect(screen.getByText('Task t1')).toBeInTheDocument();
    });

    it('handles groups with empty task arrays gracefully', () => {
      const groups: TaskGroupData[] = [
        { id: 'g1', label: 'Group 1', tasks: [] },
        { id: 'g2', label: 'Group 2', tasks: [] },
      ];

      render(<TaskGroup groups={groups} />);

      // Headers should still be visible
      expect(screen.getByText('Group 1')).toBeInTheDocument();
      expect(screen.getByText('Group 2')).toBeInTheDocument();

      // Count should show 0
      expect(screen.getByTestId('task-group-header-g1-count')).toHaveTextContent('0');
      expect(screen.getByTestId('task-group-header-g2-count')).toHaveTextContent('0');
    });
  });

  // ==========================================================================
  // Collapse/Expand Tests (Uncontrolled)
  // ==========================================================================

  describe('collapse/expand (uncontrolled)', () => {
    it('expands all groups by default when defaultCollapsed is false', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} defaultCollapsed={false} />);

      // All tasks should be visible
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
      expect(screen.getByText('Meeting with team')).toBeInTheDocument();
      expect(screen.getByText('Project deadline')).toBeInTheDocument();
    });

    it('collapses all groups initially when defaultCollapsed is true', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} defaultCollapsed={true} />);

      // Tasks should not be visible
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
      expect(screen.queryByText('Meeting with team')).not.toBeInTheDocument();
      expect(screen.queryByText('Project deadline')).not.toBeInTheDocument();

      // Headers should still be visible
      expect(screen.getByText('Today')).toBeInTheDocument();
      expect(screen.getByText('Tomorrow')).toBeInTheDocument();
      expect(screen.getByText('Next Week')).toBeInTheDocument();
    });

    it('toggles collapse state when header button is clicked', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      // Tasks are initially visible
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();

      // Click to collapse
      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      // Tasks should be hidden
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
      expect(screen.queryByText('Call mom')).not.toBeInTheDocument();

      // Click to expand
      await user.click(todayHeader);

      // Tasks should be visible again
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
      expect(screen.getByText('Call mom')).toBeInTheDocument();
    });

    it('hides tasks when group is collapsed', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      // Today's tasks should be hidden
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
      expect(screen.queryByText('Call mom')).not.toBeInTheDocument();
    });

    it('shows tasks when group is expanded', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} defaultCollapsed={true} />);

      // Initially collapsed
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();

      // Expand
      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      // Now visible
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
      expect(screen.getByText('Call mom')).toBeInTheDocument();
    });

    it('toggling one group does not affect others', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      // Collapse Today
      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      // Today's tasks should be hidden
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();

      // Other groups' tasks should still be visible
      expect(screen.getByText('Meeting with team')).toBeInTheDocument();
      expect(screen.getByText('Project deadline')).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // Controlled Mode Tests
  // ==========================================================================

  describe('controlled mode', () => {
    it('uses collapsedGroupIds prop when provided (controlled mode)', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} collapsedGroupIds={['today', 'next-week']} />);

      // Today and Next Week should be collapsed
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
      expect(screen.queryByText('Project deadline')).not.toBeInTheDocument();

      // Tomorrow should be expanded
      expect(screen.getByText('Meeting with team')).toBeInTheDocument();
    });

    it('calls onToggleCollapse with groupId when header clicked in controlled mode', async () => {
      const user = userEvent.setup();
      const onToggleCollapse = vi.fn();
      const groups = createMockGroups();

      render(
        <TaskGroup groups={groups} collapsedGroupIds={[]} onToggleCollapse={onToggleCollapse} />
      );

      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      expect(onToggleCollapse).toHaveBeenCalledTimes(1);
      expect(onToggleCollapse).toHaveBeenCalledWith('today');
    });

    it('does not update internal state in controlled mode', async () => {
      const user = userEvent.setup();
      const onToggleCollapse = vi.fn();
      const groups = createMockGroups();

      render(
        <TaskGroup groups={groups} collapsedGroupIds={[]} onToggleCollapse={onToggleCollapse} />
      );

      // Click to "toggle" - but since it's controlled, nothing should change
      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      // Tasks should still be visible because parent hasn't updated collapsedGroupIds
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
    });

    it('responds to collapsedGroupIds prop changes', () => {
      const groups = createMockGroups();
      const { rerender } = render(<TaskGroup groups={groups} collapsedGroupIds={[]} />);

      // Initially expanded
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();

      // Collapse via prop change
      rerender(<TaskGroup groups={groups} collapsedGroupIds={['today']} />);

      // Now collapsed
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
    });
  });

  // ==========================================================================
  // Accessibility Tests
  // ==========================================================================

  describe('accessibility', () => {
    it('renders headers as button elements', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      expect(todayHeader.tagName).toBe('BUTTON');
    });

    it('sets aria-expanded=true on expanded group headers', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      expect(todayHeader).toHaveAttribute('aria-expanded', 'true');
    });

    it('sets aria-expanded=false on collapsed group headers', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      await user.click(todayHeader);

      expect(todayHeader).toHaveAttribute('aria-expanded', 'false');
    });

    it('links aria-controls to content region', () => {
      const groups: TaskGroupData[] = [{ id: 'empty-test', label: 'Empty', tasks: [] }];
      render(<TaskGroup groups={groups} />);

      const header = screen.getByTestId('task-group-header-empty-test');
      const controlsId = header.getAttribute('aria-controls');

      expect(controlsId).toBeTruthy();
      // The content region should have this ID
      const contentRegion = document.getElementById(controlsId!);
      expect(contentRegion).toBeInTheDocument();
    });

    it('headers are focusable and in tab order', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      expect(todayHeader).not.toHaveAttribute('tabindex', '-1');
      // Buttons are focusable by default
    });

    it('Enter key on focused header toggles collapse', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      todayHeader.focus();

      // Press Enter
      await user.keyboard('{Enter}');

      // Should be collapsed
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
    });

    it('Space key on focused header toggles collapse', async () => {
      const user = userEvent.setup();
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} />);

      const todayHeader = screen.getByTestId('task-group-header-today');
      todayHeader.focus();

      // Press Space
      await user.keyboard(' ');

      // Should be collapsed
      expect(screen.queryByText('Buy groceries')).not.toBeInTheDocument();
    });
  });

  // ==========================================================================
  // Integration Tests
  // ==========================================================================

  describe('integration', () => {
    it('passes selectedTaskId to TaskItem components', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} selectedTaskId="task-2" />);

      // Find the task item container for task-2
      const taskContainer = screen.getByTestId('task-group-task-task-2');
      // The TaskItem inside should have aria-selected=true
      const taskItem = within(taskContainer).getByRole('option');
      expect(taskItem).toHaveAttribute('aria-selected', 'true');
    });

    it('calls onSelectTask when task is selected', async () => {
      const user = userEvent.setup();
      const onSelectTask = vi.fn();
      const groups = createMockGroups();

      render(<TaskGroup groups={groups} onSelectTask={onSelectTask} />);

      // Click on a task
      const taskItem = screen.getByText('Buy groceries');
      await user.click(taskItem);

      expect(onSelectTask).toHaveBeenCalledWith('task-1');
    });

    it('calls onToggleComplete when task completion toggled', async () => {
      const user = userEvent.setup();
      const onToggleComplete = vi.fn();
      const groups = createMockGroups();

      render(<TaskGroup groups={groups} onToggleComplete={onToggleComplete} />);

      // Find the checkbox for the first task
      const checkboxes = screen.getAllByRole('checkbox');
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      await user.click(checkboxes[0]!);

      expect(onToggleComplete).toHaveBeenCalledWith('task-1', true);
    });

    it('uses custom data-testid when provided', () => {
      const groups = createMockGroups();
      render(<TaskGroup groups={groups} data-testid="my-grouped-list" />);

      expect(screen.getByTestId('my-grouped-list')).toBeInTheDocument();
      expect(screen.getByTestId('my-grouped-list-header-today')).toBeInTheDocument();
    });
  });

  // ==========================================================================
  // buildFlatRows Utility Tests
  // ==========================================================================

  describe('buildFlatRows', () => {
    it('creates header rows with correct taskCount', () => {
      const groups: TaskGroupData[] = [
        {
          id: 'g1',
          label: 'Group 1',
          tasks: [createMockTask({ id: 't1' }), createMockTask({ id: 't2' })],
        },
        { id: 'g2', label: 'Group 2', tasks: [createMockTask({ id: 't3' })] },
      ];

      const rows = buildFlatRows(groups, []);

      // Find header rows
      const headers = rows.filter((r) => r.type === 'header');
      expect(headers).toHaveLength(2);
      expect(headers[0]).toEqual({
        type: 'header',
        groupId: 'g1',
        label: 'Group 1',
        taskCount: 2,
        isCollapsed: false,
      });
      expect(headers[1]).toEqual({
        type: 'header',
        groupId: 'g2',
        label: 'Group 2',
        taskCount: 1,
        isCollapsed: false,
      });
    });

    it('excludes task rows for collapsed groups', () => {
      const groups: TaskGroupData[] = [
        {
          id: 'g1',
          label: 'Group 1',
          tasks: [createMockTask({ id: 't1' }), createMockTask({ id: 't2' })],
        },
        { id: 'g2', label: 'Group 2', tasks: [createMockTask({ id: 't3' })] },
      ];

      const rows = buildFlatRows(groups, ['g1']); // g1 is collapsed

      // Should have 2 headers + 1 task (from g2)
      expect(rows).toHaveLength(3);

      // First row is g1 header (collapsed)
      expect(rows[0]).toMatchObject({
        type: 'header',
        groupId: 'g1',
        isCollapsed: true,
      });

      // Second row is g2 header (expanded)
      expect(rows[1]).toMatchObject({
        type: 'header',
        groupId: 'g2',
        isCollapsed: false,
      });

      // Third row is t3 task
      expect(rows[2]).toMatchObject({
        type: 'task',
        groupId: 'g2',
      });

      // No tasks from g1
      const g1Tasks = rows.filter((r) => r.type === 'task' && r.groupId === 'g1');
      expect(g1Tasks).toHaveLength(0);
    });

    it('preserves group and task order', () => {
      const groups: TaskGroupData[] = [
        {
          id: 'g1',
          label: 'First',
          tasks: [createMockTask({ id: 't1' }), createMockTask({ id: 't2' })],
        },
        { id: 'g2', label: 'Second', tasks: [createMockTask({ id: 't3' })] },
        {
          id: 'g3',
          label: 'Third',
          tasks: [createMockTask({ id: 't4' }), createMockTask({ id: 't5' })],
        },
      ];

      const rows = buildFlatRows(groups, []);

      // Expected order: h1, t1, t2, h2, t3, h3, t4, t5
      expect(rows.map((r) => (r.type === 'header' ? `h-${r.groupId}` : `t-${r.task.id}`))).toEqual([
        'h-g1',
        't-t1',
        't-t2',
        'h-g2',
        't-t3',
        'h-g3',
        't-t4',
        't-t5',
      ]);
    });

    it('handles empty groups array', () => {
      const rows = buildFlatRows([], []);
      expect(rows).toHaveLength(0);
    });

    it('handles groups with empty tasks', () => {
      const groups: TaskGroupData[] = [{ id: 'empty', label: 'Empty Group', tasks: [] }];

      const rows = buildFlatRows(groups, []);

      // Just the header, no tasks
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        type: 'header',
        groupId: 'empty',
        taskCount: 0,
      });
    });

    it('handles all groups collapsed', () => {
      const groups: TaskGroupData[] = [
        { id: 'g1', label: 'Group 1', tasks: [createMockTask({ id: 't1' })] },
        { id: 'g2', label: 'Group 2', tasks: [createMockTask({ id: 't2' })] },
      ];

      const rows = buildFlatRows(groups, ['g1', 'g2']);

      // Just headers, no tasks
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.type === 'header')).toBe(true);
    });
  });
});
