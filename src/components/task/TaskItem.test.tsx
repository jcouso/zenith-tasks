import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TaskItem } from './TaskItem';
import type { Task } from '../../types/task';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-123',
    title: 'Test Task',
    description: null,
    status: 'inbox',
    priority: 'p2',
    dueDate: '2025-01-20',
    dueTime: null,
    tags: ['work', 'urgent'],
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

describe('TaskItem', () => {
  // Mock the current date for consistent testing
  const mockNow = new Date(2025, 0, 15, 14, 0); // Jan 15, 2025 at 2:00 PM

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(mockNow);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const defaultProps = {
    task: createMockTask(),
    isSelected: false,
    tabIndex: -1,
    id: 'task-item-123',
    onToggleComplete: vi.fn(),
    onClick: vi.fn(),
    onFocus: vi.fn(),
  };

  describe('renders task content', () => {
    it('renders task title', () => {
      render(<TaskItem {...defaultProps} />);
      expect(screen.getByText('Test Task')).toBeInTheDocument();
    });

    it('renders priority indicator', () => {
      render(<TaskItem {...defaultProps} />);
      expect(screen.getByRole('img', { name: /priority 2/i })).toBeInTheDocument();
    });

    it('renders due date', () => {
      render(<TaskItem {...defaultProps} />);
      // Jan 20 should be shown as "Mon, Jan 20" since it's in the same year
      expect(screen.getByText(/Jan 20/)).toBeInTheDocument();
    });

    it('renders tags (hidden on mobile)', () => {
      render(<TaskItem {...defaultProps} />);
      // Tags are hidden on mobile (sm:flex), but should be in the DOM
      expect(screen.getByText('work')).toBeInTheDocument();
      expect(screen.getByText('urgent')).toBeInTheDocument();
    });
  });

  describe('checkbox behavior', () => {
    it('checkbox click does not trigger row onClick (event propagation)', () => {
      const onToggleComplete = vi.fn();
      const onClick = vi.fn();

      render(<TaskItem {...defaultProps} onToggleComplete={onToggleComplete} onClick={onClick} />);

      // Find the checkbox by its accessible label
      const checkbox = screen.getByRole('checkbox', { name: /mark "test task" as complete/i });

      // Click the checkbox
      fireEvent.click(checkbox);

      // onToggleComplete should be called
      expect(onToggleComplete).toHaveBeenCalledWith('task-123', true);

      // onClick should NOT be called (stopPropagation worked)
      expect(onClick).not.toHaveBeenCalled();
    });

    it('row click triggers onClick', () => {
      const onClick = vi.fn();

      render(<TaskItem {...defaultProps} onClick={onClick} />);

      // Click the row (on the title area, not the checkbox)
      const title = screen.getByText('Test Task');
      fireEvent.click(title);

      expect(onClick).toHaveBeenCalledWith('task-123');
    });

    it('checkbox shows checked state when task is completed', () => {
      const completedTask = createMockTask({
        completedAt: '2025-01-14T10:00:00Z',
      });

      render(<TaskItem {...defaultProps} task={completedTask} />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeChecked();
    });

    it('checkbox shows unchecked state when task is not completed', () => {
      render(<TaskItem {...defaultProps} />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();
    });
  });

  describe('selection state', () => {
    it('applies data-selected attribute when isSelected is true', () => {
      render(<TaskItem {...defaultProps} isSelected={true} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('data-selected', 'true');
      expect(row).toHaveAttribute('aria-selected', 'true');
    });

    it('does not have data-selected when isSelected is false', () => {
      render(<TaskItem {...defaultProps} isSelected={false} />);

      const row = screen.getByRole('option');
      expect(row).not.toHaveAttribute('data-selected');
      expect(row).toHaveAttribute('aria-selected', 'false');
    });

    it('applies selection highlight class when selected', () => {
      render(<TaskItem {...defaultProps} isSelected={true} />);

      const row = screen.getByRole('option');
      expect(row).toHaveClass('bg-surface-secondary');
    });
  });

  describe('overdue styling', () => {
    it('applies overdue styling for past due dates (incomplete tasks)', () => {
      const overdueTask = createMockTask({
        dueDate: '2025-01-14', // Yesterday
        completedAt: null,
      });

      render(<TaskItem {...defaultProps} task={overdueTask} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('data-overdue', 'true');
      expect(row).toHaveClass('border-l-red-500');
    });

    it('does not apply overdue styling when task is completed', () => {
      const completedOverdueTask = createMockTask({
        dueDate: '2025-01-14', // Yesterday
        completedAt: '2025-01-14T15:00:00Z',
      });

      render(<TaskItem {...defaultProps} task={completedOverdueTask} />);

      const row = screen.getByRole('option');
      expect(row).not.toHaveAttribute('data-overdue');
      expect(row).not.toHaveClass('border-l-red-500');
    });

    it('does not apply overdue styling for future due dates', () => {
      const futureDueTask = createMockTask({
        dueDate: '2025-01-20',
      });

      render(<TaskItem {...defaultProps} task={futureDueTask} />);

      const row = screen.getByRole('option');
      expect(row).not.toHaveAttribute('data-overdue');
    });

    it('applies overdue styling for today with past dueTime', () => {
      const todayPastTimeTask = createMockTask({
        dueDate: '2025-01-15', // Today
        dueTime: '10:00', // Past time (now is 14:00)
        completedAt: null,
      });

      render(<TaskItem {...defaultProps} task={todayPastTimeTask} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('data-overdue', 'true');
    });

    it('does not apply overdue styling for today with future dueTime', () => {
      const todayFutureTimeTask = createMockTask({
        dueDate: '2025-01-15', // Today
        dueTime: '16:00', // Future time (now is 14:00)
        completedAt: null,
      });

      render(<TaskItem {...defaultProps} task={todayFutureTimeTask} />);

      const row = screen.getByRole('option');
      expect(row).not.toHaveAttribute('data-overdue');
    });
  });

  describe('completed task styling', () => {
    it('applies data-completed attribute for completed tasks', () => {
      const completedTask = createMockTask({
        completedAt: '2025-01-14T10:00:00Z',
      });

      render(<TaskItem {...defaultProps} task={completedTask} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('data-completed', 'true');
    });

    it('applies line-through styling to title for completed tasks', () => {
      const completedTask = createMockTask({
        completedAt: '2025-01-14T10:00:00Z',
      });

      render(<TaskItem {...defaultProps} task={completedTask} />);

      const title = screen.getByText('Test Task');
      expect(title).toHaveClass('line-through');
    });

    it('does not apply line-through styling for incomplete tasks', () => {
      render(<TaskItem {...defaultProps} />);

      const title = screen.getByText('Test Task');
      expect(title).not.toHaveClass('line-through');
    });
  });

  describe('keyboard navigation', () => {
    it('has correct ARIA attributes for listbox pattern', () => {
      render(<TaskItem {...defaultProps} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('role', 'option');
      expect(row).toHaveAttribute('tabindex', '-1');
      expect(row).toHaveAttribute('id', 'task-item-123');
    });

    it('uses tabIndex from props', () => {
      render(<TaskItem {...defaultProps} tabIndex={0} />);

      const row = screen.getByRole('option');
      expect(row).toHaveAttribute('tabindex', '0');
    });

    it('triggers onClick on Enter key', () => {
      const onClick = vi.fn();

      render(<TaskItem {...defaultProps} onClick={onClick} tabIndex={0} />);

      const row = screen.getByRole('option');
      row.focus();

      fireEvent.keyDown(row, { key: 'Enter' });

      expect(onClick).toHaveBeenCalledWith('task-123');
    });

    it('triggers onClick on Space key', () => {
      const onClick = vi.fn();

      render(<TaskItem {...defaultProps} onClick={onClick} tabIndex={0} />);

      const row = screen.getByRole('option');
      row.focus();

      fireEvent.keyDown(row, { key: ' ' });

      expect(onClick).toHaveBeenCalledWith('task-123');
    });

    it('calls onFocus when focused', () => {
      const onFocus = vi.fn();

      render(<TaskItem {...defaultProps} onFocus={onFocus} tabIndex={0} />);

      const row = screen.getByRole('option');
      fireEvent.focus(row);

      expect(onFocus).toHaveBeenCalled();
    });
  });

  describe('handles missing optional fields', () => {
    it('renders without tags', () => {
      const taskWithoutTags = createMockTask({ tags: [] });

      render(<TaskItem {...defaultProps} task={taskWithoutTags} />);

      expect(screen.getByText('Test Task')).toBeInTheDocument();
      // No tags should be rendered
      expect(screen.queryByText('work')).not.toBeInTheDocument();
    });

    it('renders without due date', () => {
      const taskWithoutDueDate = createMockTask({ dueDate: null });

      render(<TaskItem {...defaultProps} task={taskWithoutDueDate} />);

      expect(screen.getByText('Test Task')).toBeInTheDocument();
      // No date element should be rendered
      expect(screen.queryByText(/Jan/)).not.toBeInTheDocument();
    });

    it('renders without onClick handler', () => {
      // Create props without onClick
      const { onClick: _unused, ...propsWithoutClick } = defaultProps;
      render(<TaskItem {...propsWithoutClick} />);

      // Should not throw
      expect(screen.getByText('Test Task')).toBeInTheDocument();
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      render(<TaskItem {...defaultProps} className="custom-class" />);

      const row = screen.getByRole('option');
      expect(row).toHaveClass('custom-class');
    });
  });

  describe('title attribute for truncation', () => {
    it('has title attribute on task title for tooltip on truncation', () => {
      render(<TaskItem {...defaultProps} />);

      const title = screen.getByText('Test Task');
      expect(title).toHaveAttribute('title', 'Test Task');
    });
  });
});
