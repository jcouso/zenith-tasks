import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { VirtualTaskList, type VirtualTaskListHandle, ITEM_HEIGHT } from '../VirtualTaskList';
import { generateMockTasks, generateMockTask } from '@/test/utils/performanceHelpers';

/**
 * Note: react-window requires actual DOM measurements to render items.
 * In jsdom, the internal list may not render items because computed dimensions
 * are 0 even with the ResizeObserver mock. These tests focus on the component's
 * public API and behavior that can be reliably tested in jsdom.
 *
 * For full virtualization behavior testing including ARIA attributes on rows,
 * DOM node counting, and scroll behavior, use the E2E tests in Playwright.
 */

describe('VirtualTaskList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('empty list handling', () => {
    it('renders empty list without crashing', () => {
      render(<VirtualTaskList tasks={[]} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();
    });

    it('empty list has correct ARIA attributes', () => {
      render(<VirtualTaskList tasks={[]} aria-label="Empty task list" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Empty task list');
      expect(listbox).toHaveAttribute('tabIndex', '0');
    });

    it('empty list has no option elements', () => {
      render(<VirtualTaskList tasks={[]} />);

      const options = screen.queryAllByRole('option');
      expect(options).toHaveLength(0);
    });
  });

  describe('container attributes', () => {
    it('renders container with correct ARIA listbox role', () => {
      const tasks = generateMockTasks(5);
      render(<VirtualTaskList tasks={tasks} aria-label="My tasks" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'My tasks');
      expect(listbox).toHaveAttribute('tabIndex', '0');
    });

    it('applies custom className to container', () => {
      const tasks = generateMockTasks(3);
      render(<VirtualTaskList tasks={tasks} className="custom-class" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox.className).toContain('custom-class');
    });

    it('applies custom data-testid to container', () => {
      const tasks = generateMockTasks(3);
      render(<VirtualTaskList tasks={tasks} data-testid="my-task-list" />);

      expect(screen.getByTestId('my-task-list')).toBeInTheDocument();
    });

    it('uses default aria-label when not provided', () => {
      const tasks = generateMockTasks(3);
      render(<VirtualTaskList tasks={tasks} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Task list');
    });
  });

  describe('aria-activedescendant', () => {
    it('container has aria-activedescendant when task is selected', () => {
      const tasks = generateMockTasks(5);
      const selectedTask = tasks[1]!;

      render(<VirtualTaskList tasks={tasks} selectedTaskId={selectedTask.id} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', `task-option-${selectedTask.id}`);
    });

    it('container has no aria-activedescendant when nothing selected', () => {
      const tasks = generateMockTasks(5);

      render(<VirtualTaskList tasks={tasks} selectedTaskId={null} />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });

    it('container has no aria-activedescendant for invalid taskId', () => {
      const tasks = generateMockTasks(5);

      render(<VirtualTaskList tasks={tasks} selectedTaskId="non-existent-id" />);

      const listbox = screen.getByRole('listbox');
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });

    it('clears aria-activedescendant when selected task is removed', () => {
      const tasks = generateMockTasks(10);
      const selectedTask = tasks[5]!;

      const { rerender } = render(
        <VirtualTaskList tasks={tasks} selectedTaskId={selectedTask.id} />
      );

      // Verify it's set initially
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', `task-option-${selectedTask.id}`);

      // Remove the selected task
      const remainingTasks = tasks.filter((t) => t.id !== selectedTask.id);
      rerender(<VirtualTaskList tasks={remainingTasks} selectedTaskId={selectedTask.id} />);

      // Should be cleared since task doesn't exist
      expect(listbox).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('scrollToItem imperative handle', () => {
    it('exposes scrollToItem method via ref', () => {
      const tasks = generateMockTasks(5);
      const ref = createRef<VirtualTaskListHandle>();

      render(<VirtualTaskList ref={ref} tasks={tasks} />);

      expect(ref.current).toBeDefined();
      expect(typeof ref.current?.scrollToItem).toBe('function');
    });

    it('scrollToItem does not throw with valid taskId', () => {
      const tasks = generateMockTasks(100);
      const ref = createRef<VirtualTaskListHandle>();

      render(<VirtualTaskList ref={ref} tasks={tasks} />);

      // Should not throw
      expect(() => ref.current?.scrollToItem(tasks[50]!.id)).not.toThrow();
    });

    it('scrollToItem handles invalid taskId gracefully', () => {
      const tasks = generateMockTasks(100);
      const ref = createRef<VirtualTaskListHandle>();

      render(<VirtualTaskList ref={ref} tasks={tasks} />);

      // Should not throw for non-existent ID
      expect(() => ref.current?.scrollToItem('non-existent-id')).not.toThrow();
    });

    it('scrollToItem handles empty string gracefully', () => {
      const tasks = generateMockTasks(100);
      const ref = createRef<VirtualTaskListHandle>();

      render(<VirtualTaskList ref={ref} tasks={tasks} />);

      expect(() => ref.current?.scrollToItem('')).not.toThrow();
    });
  });

  describe('props handling', () => {
    it('re-renders when tasks change', () => {
      const tasks = generateMockTasks(5);
      const { rerender } = render(<VirtualTaskList tasks={tasks} />);

      const newTasks = generateMockTasks(10);
      rerender(<VirtualTaskList tasks={newTasks} />);

      // Component should still render without errors
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('handles rapid task additions without crashing', () => {
      const initialTasks = generateMockTasks(10);

      const { rerender } = render(<VirtualTaskList tasks={initialTasks} />);

      // Add more tasks rapidly
      let currentTasks = [...initialTasks];
      for (let i = 0; i < 10; i++) {
        const newTask = generateMockTask({
          id: `new-task-${String(i)}`,
          title: `New Task ${String(i)}`,
        });
        currentTasks = [...currentTasks, newTask];
        rerender(<VirtualTaskList tasks={currentTasks} />);
      }

      // Should not crash
      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();
    });

    it('updates aria-activedescendant when selectedTaskId changes', () => {
      const tasks = generateMockTasks(100);

      const { rerender } = render(<VirtualTaskList tasks={tasks} selectedTaskId={null} />);

      // Change selection
      rerender(<VirtualTaskList tasks={tasks} selectedTaskId={tasks[50]!.id} />);

      // Selection should be reflected in aria-activedescendant
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-activedescendant', `task-option-${tasks[50]!.id}`);
    });
  });

  describe('ITEM_HEIGHT export', () => {
    it('exports ITEM_HEIGHT constant', () => {
      expect(ITEM_HEIGHT).toBe(44);
    });

    it('ITEM_HEIGHT is a positive number', () => {
      expect(typeof ITEM_HEIGHT).toBe('number');
      expect(ITEM_HEIGHT).toBeGreaterThan(0);
    });
  });
});
