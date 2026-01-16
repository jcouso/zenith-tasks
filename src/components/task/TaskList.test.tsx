import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskList } from './TaskList';
import type { Task } from '@/types';

/**
 * Note: TaskList now uses VirtualTaskList internally for rendering.
 * In jsdom, virtualized rows may not render because AutoSizer requires
 * actual DOM measurements. Tests focus on:
 * - Container-level behavior (ARIA attributes, keyboard navigation)
 * - Empty state rendering
 * - Callback wiring (via props passed to VirtualTaskList)
 *
 * For full interaction testing with individual TaskItems (clicks, focus,
 * checkbox toggles), use E2E tests with Playwright.
 */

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

// Create array of mock tasks
function createMockTasks(count: number): Task[] {
  return Array.from({ length: count }, (_, i) =>
    createMockTask({
      id: `task-${String(i + 1)}`,
      title: `Task ${String(i + 1)}`,
      order: i,
    })
  );
}

describe('TaskList', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  const defaultProps = {
    tasks: createMockTasks(3),
    selectedTaskId: null as string | null,
    onTaskSelect: vi.fn(),
    onTaskClick: vi.fn(),
    onTaskComplete: vi.fn(),
  };

  // Reset mocks before each test
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('core rendering', () => {
    it('renders container with listbox role', () => {
      render(<TaskList {...defaultProps} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();
    });

    it('renders empty state when no tasks', () => {
      render(<TaskList {...defaultProps} tasks={[]} />);

      // Empty state should be rendered
      expect(screen.getByTestId('task-list-empty')).toBeInTheDocument();
      // No listbox should be present
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('has correct ARIA attributes on listbox', () => {
      render(<TaskList {...defaultProps} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Task list');
      expect(listbox).toHaveAttribute('tabindex', '0');
    });

    it('uses custom aria-label when provided', () => {
      render(<TaskList {...defaultProps} aria-label="Inbox tasks" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Inbox tasks');
    });

    it('container has tabIndex={0} for focusability', () => {
      render(<TaskList {...defaultProps} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('tabindex', '0');
    });
  });

  describe('empty state', () => {
    it('shows provided empty state variant', () => {
      render(<TaskList {...defaultProps} tasks={[]} emptyStateVariant="inbox" />);

      // Empty state with inbox variant content
      expect(screen.getByText('Inbox is empty')).toBeInTheDocument();
    });

    it('CTA button only rendered when onEmptyAction provided', () => {
      render(<TaskList {...defaultProps} tasks={[]} />);

      // No action button by default
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('CTA button calls onEmptyAction when clicked', async () => {
      const user = userEvent.setup();
      const onEmptyAction = vi.fn();

      render(
        <TaskList
          {...defaultProps}
          tasks={[]}
          onEmptyAction={onEmptyAction}
          emptyActionLabel="New Task"
        />
      );

      const button = screen.getByRole('button', { name: 'New Task' });
      await user.click(button);

      expect(onEmptyAction).toHaveBeenCalledTimes(1);
    });

    it('uses custom action label when provided', () => {
      const onEmptyAction = vi.fn();

      render(
        <TaskList
          {...defaultProps}
          tasks={[]}
          onEmptyAction={onEmptyAction}
          emptyActionLabel="Create First Task"
        />
      );

      expect(screen.getByRole('button', { name: 'Create First Task' })).toBeInTheDocument();
    });
  });

  describe('selection (container-level)', () => {
    it('sets aria-activedescendant when task is selected', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const listbox = screen.getByRole('listbox');
      // VirtualTaskList uses task-option-{id} format
      expect(listbox).toHaveAttribute('aria-activedescendant', 'task-option-task-2');
    });

    it('aria-activedescendant is undefined when no selection', () => {
      render(<TaskList {...defaultProps} selectedTaskId={null} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });

    it('clears aria-activedescendant when selected task is removed', () => {
      const { rerender } = render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', 'task-option-task-2');

      // Remove task-2 from tasks
      const remainingTasks = defaultProps.tasks.filter((t) => t.id !== 'task-2');
      rerender(<TaskList {...defaultProps} tasks={remainingTasks} selectedTaskId="task-2" />);

      // Should be cleared since task doesn't exist
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('keyboard navigation', () => {
    it('j key calls onTaskSelect with next task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'j' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('ArrowDown calls onTaskSelect with next task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'ArrowDown' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('k key calls onTaskSelect with previous task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-2" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'k' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('ArrowUp calls onTaskSelect with previous task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-2" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'ArrowUp' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('navigation stops at first item (no wrap)', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'k' });

      // Should not call onTaskSelect since we're at the first item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('navigation stops at last item (no wrap)', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-3" onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'j' });

      // Should not call onTaskSelect since we're at the last item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('when selectedTaskId not in tasks, navigation selects first item', () => {
      const onTaskSelect = vi.fn();

      render(
        <TaskList {...defaultProps} selectedTaskId="nonexistent-task" onTaskSelect={onTaskSelect} />
      );

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'j' });

      // Should select first task
      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('when no selection, down arrow selects first item', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId={null} onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'ArrowDown' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('when no selection, up arrow selects last item', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId={null} onTaskSelect={onTaskSelect} />);

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'ArrowUp' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-3');
    });

    it('keyboard navigation disabled when keyboardNavEnabled=false', () => {
      const onTaskSelect = vi.fn();

      render(
        <TaskList
          {...defaultProps}
          selectedTaskId="task-1"
          onTaskSelect={onTaskSelect}
          keyboardNavEnabled={false}
        />
      );

      const container = screen.getByTestId('task-list');
      fireEvent.keyDown(container, { key: 'j' });

      expect(onTaskSelect).not.toHaveBeenCalled();
    });
  });

  describe('data-testid', () => {
    it('uses default data-testid', () => {
      render(<TaskList {...defaultProps} />);

      expect(screen.getByTestId('task-list')).toBeInTheDocument();
    });

    it('uses custom data-testid', () => {
      render(<TaskList {...defaultProps} data-testid="my-task-list" />);

      expect(screen.getByTestId('my-task-list')).toBeInTheDocument();
    });

    it('empty state uses derived data-testid', () => {
      render(<TaskList {...defaultProps} tasks={[]} data-testid="inbox-list" />);

      expect(screen.getByTestId('inbox-list-empty')).toBeInTheDocument();
    });

    it('virtual list uses derived data-testid', () => {
      render(<TaskList {...defaultProps} />);

      expect(screen.getByTestId('task-list-virtual')).toBeInTheDocument();
    });
  });

  describe('props passing to VirtualTaskList', () => {
    it('passes tasks to VirtualTaskList', () => {
      const tasks = createMockTasks(5);
      render(<TaskList {...defaultProps} tasks={tasks} />);

      // VirtualTaskList receives the tasks - we can verify via container testid
      expect(screen.getByTestId('task-list-virtual')).toBeInTheDocument();
    });

    it('passes selectedTaskId to VirtualTaskList', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      // Verify via aria-activedescendant which is set by VirtualTaskList
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', 'task-option-task-2');
    });

    it('updates when tasks prop changes', () => {
      const { rerender } = render(<TaskList {...defaultProps} />);

      const newTasks = createMockTasks(5);
      rerender(<TaskList {...defaultProps} tasks={newTasks} />);

      // Component re-renders without error
      expect(screen.getByTestId('task-list-virtual')).toBeInTheDocument();
    });

    it('updates when selectedTaskId prop changes', () => {
      const { rerender } = render(<TaskList {...defaultProps} selectedTaskId={null} />);

      rerender(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', 'task-option-task-2');
    });
  });
});
