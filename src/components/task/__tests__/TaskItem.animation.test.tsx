// src/components/task/__tests__/TaskItem.animation.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TaskItem } from '../TaskItem';
import type { Task } from '@/types/task';

const mockTask: Task = {
  id: 'task-123',
  title: 'Test Task',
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
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  completedAt: null,
  order: 0,
};

describe('TaskItem animation props', () => {
  const defaultProps = {
    task: mockTask,
    isSelected: false,
    tabIndex: 0,
    id: 'task-item-123',
    onToggleComplete: vi.fn(),
  };

  describe('isEntering prop', () => {
    it('renders with animate-task-enter class when isEntering is true', () => {
      render(<TaskItem {...defaultProps} isEntering={true} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).toContain('animate-task-enter');
    });

    it('does not have animate-task-enter class when isEntering is false', () => {
      render(<TaskItem {...defaultProps} isEntering={false} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).not.toContain('animate-task-enter');
    });

    it('does not have animate-task-enter class when isEntering is undefined', () => {
      render(<TaskItem {...defaultProps} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).not.toContain('animate-task-enter');
    });
  });

  describe('isExiting prop', () => {
    it('renders with animate-task-exit class when isExiting is true', () => {
      render(<TaskItem {...defaultProps} isExiting={true} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).toContain('animate-task-exit');
    });

    it('does not have animate-task-exit class when isExiting is false', () => {
      render(<TaskItem {...defaultProps} isExiting={false} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).not.toContain('animate-task-exit');
    });

    it('does not have animate-task-exit class when isExiting is undefined', () => {
      render(<TaskItem {...defaultProps} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).not.toContain('animate-task-exit');
    });
  });

  describe('combined animation states', () => {
    it('can have both animation classes simultaneously', () => {
      // This is an edge case that shouldn't happen in practice,
      // but the component should handle it gracefully
      render(<TaskItem {...defaultProps} isEntering={true} isExiting={true} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).toContain('animate-task-enter');
      expect(taskItem.className).toContain('animate-task-exit');
    });

    it('animation classes do not affect other styling', () => {
      render(<TaskItem {...defaultProps} isEntering={true} isSelected={true} />);

      const taskItem = screen.getByRole('option');
      // Should have animation class
      expect(taskItem.className).toContain('animate-task-enter');
      // Should still have selection styling
      expect(taskItem.className).toContain('bg-surface-secondary');
    });
  });

  describe('animation with task states', () => {
    it('completed task with isEntering renders correctly', () => {
      const completedTask = { ...mockTask, completedAt: '2024-01-01T00:00:00.000Z' };
      render(<TaskItem {...defaultProps} task={completedTask} isEntering={true} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).toContain('animate-task-enter');
      expect(taskItem).toHaveAttribute('data-completed', 'true');
    });

    it('overdue task with isExiting renders correctly', () => {
      const overdueTask = { ...mockTask, dueDate: '2020-01-01' };
      render(<TaskItem {...defaultProps} task={overdueTask} isExiting={true} />);

      const taskItem = screen.getByRole('option');
      expect(taskItem.className).toContain('animate-task-exit');
      expect(taskItem).toHaveAttribute('data-overdue', 'true');
    });
  });
});
