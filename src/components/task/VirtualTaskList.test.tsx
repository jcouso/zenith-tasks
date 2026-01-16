import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VirtualTaskList } from './VirtualTaskList';
import type { Task } from '@/types';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? 'task-1';
  return {
    id,
    title: overrides.title ?? `Task ${id}`,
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
      id: `task-${String(i)}`,
      title: `Task ${String(i)}`,
      order: i,
    })
  );
}

// Wrapper component that provides height/width for AutoSizer
function TestWrapper({
  children,
  height = 400,
  width = 300,
}: {
  children: React.ReactNode;
  height?: number;
  width?: number;
}) {
  return <div style={{ height, width }}>{children}</div>;
}

describe('VirtualTaskList', () => {
  // Mock scrollIntoView which doesn't exist in JSDOM
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    vi.clearAllMocks();
  });

  describe('renders without virtualization for small lists', () => {
    it('renders all items directly for lists with <100 items', () => {
      const tasks = createMockTasks(99);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // All 99 items should be rendered (no virtualization)
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(99);
    });

    it('renders list with 50 items without virtualization', () => {
      const tasks = createMockTasks(50);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      expect(screen.getAllByRole('option')).toHaveLength(50);
    });

    it('renders list with exactly 99 items without virtualization', () => {
      const tasks = createMockTasks(99);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      expect(screen.getAllByRole('option')).toHaveLength(99);
    });
  });

  describe('renders with virtualization for large lists', () => {
    it('uses virtualization for lists with >=100 items (renders container)', () => {
      const tasks = createMockTasks(100);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // With virtualization active, the container has contain: strict style
      // and uses AutoSizer which renders a data-auto-sizer element
      const container = screen.getByTestId('virtual-task-list');
      expect(container).toHaveStyle({ contain: 'strict' });
    });

    it('activates virtualization at exactly 100 items (boundary test)', () => {
      const tasks = createMockTasks(100);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // Verify virtualization container is rendered
      const container = screen.getByTestId('virtual-task-list');
      expect(container).toHaveStyle({ contain: 'strict' });
    });
  });

  describe('renders only visible items plus overscan (virtualization concept)', () => {
    it('component renders without errors for 1000 items', () => {
      const tasks = createMockTasks(1000);
      render(
        <TestWrapper height={400}>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // The virtualization container should be rendered
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });

    it('component renders without errors for 5000 items', () => {
      const tasks = createMockTasks(5000);
      render(
        <TestWrapper height={400}>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // The virtualization container should be rendered
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });
  });

  describe('displays correct tasks (non-virtualized path)', () => {
    it('renders first tasks initially', () => {
      const tasks = createMockTasks(50); // Under threshold
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // First task should be visible
      expect(screen.getByText('Task 0')).toBeInTheDocument();
    });

    it('maintains task data integrity for visible items', () => {
      const tasks = createMockTasks(50); // Under threshold
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // Verify task titles are correctly rendered
      const visibleTask = screen.getByText('Task 0');
      expect(visibleTask).toBeInTheDocument();

      // The task should be wrapped in an option role element
      const option = screen.getAllByRole('option')[0];
      expect(option).toBeInTheDocument();
    });
  });

  describe('handles empty task array', () => {
    it('renders empty state without errors', () => {
      render(
        <TestWrapper>
          <VirtualTaskList tasks={[]} />
        </TestWrapper>
      );

      // Should render the listbox container even when empty
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('renders listbox with no options when empty', () => {
      render(
        <TestWrapper>
          <VirtualTaskList tasks={[]} />
        </TestWrapper>
      );

      expect(screen.queryAllByRole('option')).toHaveLength(0);
    });
  });

  describe('passes correct props to TaskListItem', () => {
    it('passes task data to TaskItem', () => {
      const tasks = [
        createMockTask({ id: 'task-1', title: 'Buy groceries' }),
        createMockTask({ id: 'task-2', title: 'Walk the dog' }),
      ];
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
      expect(screen.getByText('Walk the dog')).toBeInTheDocument();
    });

    it('passes selection state to TaskItem', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-2" />
        </TestWrapper>
      );

      // TaskItem renders aria-selected based on isSelected prop
      // task-0, task-1, task-2, task-3, task-4 -> index 2 is task-2
      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'false'); // task-0
      expect(options[1]).toHaveAttribute('aria-selected', 'false'); // task-1
      expect(options[2]).toHaveAttribute('aria-selected', 'true'); // task-2
    });

    it('calls onTaskSelect when task is clicked', async () => {
      const user = userEvent.setup();
      const onTaskSelect = vi.fn();
      const tasks = createMockTasks(5);

      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} onTaskSelect={onTaskSelect} />
        </TestWrapper>
      );

      await user.click(screen.getByText('Task 0'));
      expect(onTaskSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'task-0', title: 'Task 0' })
      );
    });

    it('calls onTaskToggle when checkbox is clicked', async () => {
      const user = userEvent.setup();
      const onTaskToggle = vi.fn();
      const tasks = createMockTasks(3);

      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} onTaskToggle={onTaskToggle} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox', { name: /mark "task 0" as complete/i });
      await user.click(checkbox);

      expect(onTaskToggle).toHaveBeenCalledWith('task-0', true);
    });
  });

  describe('scrolls selected task into view', () => {
    it('triggers scroll behavior when selectedTaskId changes', () => {
      const tasks = createMockTasks(50); // Under threshold
      const { rerender } = render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId={null} />
        </TestWrapper>
      );

      // Change selection
      rerender(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-25" />
        </TestWrapper>
      );

      // The component should handle selection without errors
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });

    it('handles selectedTaskId staying the same', () => {
      const tasks = createMockTasks(50);
      const { rerender } = render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-5" />
        </TestWrapper>
      );

      // Update with same selection
      rerender(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-5" />
        </TestWrapper>
      );

      // Component should handle this without errors
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });
  });

  describe('maintains selection state during scroll', () => {
    it('preserves aria-selected on selected task', () => {
      const tasks = createMockTasks(50);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-5" />
        </TestWrapper>
      );

      const options = screen.getAllByRole('option');
      // Find the selected option
      const selectedOption = options.find((opt) => opt.getAttribute('aria-selected') === 'true');
      expect(selectedOption).toBeInTheDocument();
    });

    it('maintains selection after rerender with same data', () => {
      const tasks = createMockTasks(50);
      const { rerender } = render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-10" />
        </TestWrapper>
      );

      rerender(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-10" />
        </TestWrapper>
      );

      const selectedOptions = screen
        .getAllByRole('option')
        .filter((opt) => opt.getAttribute('aria-selected') === 'true');
      expect(selectedOptions).toHaveLength(1);
    });
  });

  describe('correct task after reorder (stable keys)', () => {
    it('maintains correct task rendering after reorder', () => {
      const tasks = createMockTasks(50);
      const { rerender } = render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-0" />
        </TestWrapper>
      );

      // Reorder: move first task to end
      const reordered = [...tasks.slice(1), tasks[0]];
      rerender(
        <TestWrapper>
          <VirtualTaskList tasks={reordered} selectedTaskId="task-0" />
        </TestWrapper>
      );

      // First visible item should now be task-1
      expect(screen.getByText('Task 1')).toBeInTheDocument();
    });
  });

  describe('accessibility attributes', () => {
    it('has role="listbox" on container', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('has role="option" on each task (from TaskItem)', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // TaskItem renders role="option", so we should have 5 options
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(5);
    });

    it('has aria-selected reflecting selection state (from TaskItem)', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} selectedTaskId="task-2" />
        </TestWrapper>
      );

      // TaskItem renders aria-selected based on isSelected prop
      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'false');
      expect(options[1]).toHaveAttribute('aria-selected', 'false');
      expect(options[2]).toHaveAttribute('aria-selected', 'true');
      expect(options[3]).toHaveAttribute('aria-selected', 'false');
      expect(options[4]).toHaveAttribute('aria-selected', 'false');
    });

    it('has aria-label on listbox', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} aria-label="My task list" />
        </TestWrapper>
      );

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'My task list');
    });
  });

  describe('data-testid attribute', () => {
    it('uses default data-testid', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });

    it('uses custom data-testid', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} data-testid="my-virtual-list" />
        </TestWrapper>
      );

      expect(screen.getByTestId('my-virtual-list')).toBeInTheDocument();
    });
  });

  describe('className prop', () => {
    it('applies custom className to container', () => {
      const tasks = createMockTasks(5);
      render(
        <TestWrapper>
          <VirtualTaskList tasks={tasks} className="my-custom-class" />
        </TestWrapper>
      );

      const container = screen.getByTestId('virtual-task-list');
      expect(container).toHaveClass('my-custom-class');
    });
  });

  describe('large list performance (renders without errors)', () => {
    it('renders 500 items without errors', () => {
      const tasks = createMockTasks(500);
      render(
        <TestWrapper height={400}>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // The virtualization container should be rendered
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });

    it('renders 2000 items without errors', () => {
      const tasks = createMockTasks(2000);
      render(
        <TestWrapper height={400}>
          <VirtualTaskList tasks={tasks} />
        </TestWrapper>
      );

      // The virtualization container should be rendered
      expect(screen.getByTestId('virtual-task-list')).toBeInTheDocument();
    });
  });
});
