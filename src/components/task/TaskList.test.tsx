import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskList } from './TaskList';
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
    it('renders list of tasks correctly', () => {
      render(<TaskList {...defaultProps} />);

      expect(screen.getByText('Task 1')).toBeInTheDocument();
      expect(screen.getByText('Task 2')).toBeInTheDocument();
      expect(screen.getByText('Task 3')).toBeInTheDocument();
    });

    it('renders a TaskItem for each task with correct props', () => {
      render(<TaskList {...defaultProps} />);

      // Check all tasks are rendered as options
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(3);

      // Verify each task has the correct ID attribute
      expect(options[0]).toHaveAttribute('id', 'task-task-1');
      expect(options[1]).toHaveAttribute('id', 'task-task-2');
      expect(options[2]).toHaveAttribute('id', 'task-task-3');
    });

    it('renders empty state when no tasks', () => {
      render(<TaskList {...defaultProps} tasks={[]} />);

      // Empty state should be rendered
      expect(screen.getByTestId('task-list-empty')).toBeInTheDocument();
      // No listbox should be present
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('has correct ARIA attributes', () => {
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

    it('applies custom className', () => {
      render(<TaskList {...defaultProps} className="my-custom-class" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveClass('my-custom-class');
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

  describe('selection (controlled)', () => {
    it('TaskItem with matching selectedTaskId has aria-selected="true"', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const options = screen.getAllByRole('option');

      expect(options[0]).toHaveAttribute('aria-selected', 'false');
      expect(options[1]).toHaveAttribute('aria-selected', 'true');
      expect(options[2]).toHaveAttribute('aria-selected', 'false');
    });

    it('TaskItem with matching selectedTaskId has data-selected="true"', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-1" />);

      const options = screen.getAllByRole('option');

      expect(options[0]).toHaveAttribute('data-selected', 'true');
      expect(options[1]).not.toHaveAttribute('data-selected');
      expect(options[2]).not.toHaveAttribute('data-selected');
    });

    it('clicking TaskItem calls onTaskSelect with task ID', async () => {
      const user = userEvent.setup();
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} onTaskSelect={onTaskSelect} />);

      // Click on the title of the second task
      await user.click(screen.getByText('Task 2'));

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('sets aria-activedescendant when task is selected', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', 'task-task-2');
    });

    it('aria-activedescendant is undefined when no selection', () => {
      render(<TaskList {...defaultProps} selectedTaskId={null} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });

    it('selected item has tabIndex=0, others have tabIndex=-1', () => {
      render(<TaskList {...defaultProps} selectedTaskId="task-2" />);

      const options = screen.getAllByRole('option');

      expect(options[0]).toHaveAttribute('tabindex', '-1');
      expect(options[1]).toHaveAttribute('tabindex', '0');
      expect(options[2]).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('keyboard navigation', () => {
    it('j key calls onTaskSelect with next task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'j' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('ArrowDown calls onTaskSelect with next task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'ArrowDown' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });

    it('k key calls onTaskSelect with previous task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-2" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'k' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('ArrowUp calls onTaskSelect with previous task ID', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-2" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'ArrowUp' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('navigation stops at first item (no wrap)', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-1" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'k' });

      // Should not call onTaskSelect since we're at the first item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('navigation stops at last item (no wrap)', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId="task-3" onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'j' });

      // Should not call onTaskSelect since we're at the last item
      expect(onTaskSelect).not.toHaveBeenCalled();
    });

    it('when selectedTaskId not in tasks, navigation selects first item', () => {
      const onTaskSelect = vi.fn();

      render(
        <TaskList {...defaultProps} selectedTaskId="nonexistent-task" onTaskSelect={onTaskSelect} />
      );

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'j' });

      // Should select first task
      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('when no selection, down arrow selects first item', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId={null} onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'ArrowDown' });

      expect(onTaskSelect).toHaveBeenCalledWith('task-1');
    });

    it('when no selection, up arrow selects last item', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} selectedTaskId={null} onTaskSelect={onTaskSelect} />);

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'ArrowUp' });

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

      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { key: 'j' });

      expect(onTaskSelect).not.toHaveBeenCalled();
    });
  });

  describe('task completion', () => {
    it('calls onTaskComplete when checkbox is clicked', async () => {
      const user = userEvent.setup();
      const onTaskComplete = vi.fn();

      render(<TaskList {...defaultProps} onTaskComplete={onTaskComplete} />);

      // Find checkbox for first task
      const checkbox = screen.getByRole('checkbox', { name: /mark "task 1" as complete/i });
      await user.click(checkbox);

      expect(onTaskComplete).toHaveBeenCalledWith('task-1', true);
    });

    it('checkbox click does not trigger onTaskClick', async () => {
      const user = userEvent.setup();
      const onTaskClick = vi.fn();

      render(<TaskList {...defaultProps} onTaskClick={onTaskClick} />);

      const checkbox = screen.getByRole('checkbox', { name: /mark "task 1" as complete/i });
      await user.click(checkbox);

      expect(onTaskClick).not.toHaveBeenCalled();
    });
  });

  describe('task click', () => {
    it('clicking task row calls onTaskClick with task object', async () => {
      const user = userEvent.setup();
      const onTaskClick = vi.fn();

      render(<TaskList {...defaultProps} onTaskClick={onTaskClick} />);

      await user.click(screen.getByText('Task 2'));

      expect(onTaskClick).toHaveBeenCalledTimes(1);
      expect(onTaskClick).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'task-2',
          title: 'Task 2',
        })
      );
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
  });

  describe('focus management', () => {
    it('focusing an item updates selection via onTaskSelect', () => {
      const onTaskSelect = vi.fn();

      render(<TaskList {...defaultProps} onTaskSelect={onTaskSelect} />);

      const options = screen.getAllByRole('option');
      const secondOption = options[1];
      expect(secondOption).toBeDefined();

      // Focus the second option
      fireEvent.focus(secondOption!);

      expect(onTaskSelect).toHaveBeenCalledWith('task-2');
    });
  });
});
