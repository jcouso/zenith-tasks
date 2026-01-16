// src/components/task/__tests__/SortableSubtaskItem.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { SortableSubtaskItem } from '../SortableSubtaskItem';
import type { Subtask } from '@/types';

// Mock for media query (prefers-reduced-motion)
type MediaQueryListener = (event: MediaQueryListEvent) => void;
const listenerMap = new Map<string, Set<MediaQueryListener>>();

function createMockMediaQueryList(query: string, matches: boolean): MediaQueryList {
  if (!listenerMap.has(query)) {
    listenerMap.set(query, new Set());
  }

  const listeners = listenerMap.get(query)!;

  return {
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn((listener: MediaQueryListener) => {
      listeners.add(listener);
    }),
    removeListener: vi.fn((listener: MediaQueryListener) => {
      listeners.delete(listener);
    }),
    addEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
}

// Helper to create a mock subtask
function createMockSubtask(overrides: Partial<Subtask> = {}): Subtask {
  return {
    id: 'subtask-123',
    title: 'Test Subtask',
    completed: false,
    order: 0,
    ...overrides,
  };
}

// Wrapper to provide required DnD context
function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <DndContext>
      <SortableContext items={['subtask-123', 'subtask-456', 'subtask-789']}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

describe('SortableSubtaskItem', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
    // Default to not preferring reduced motion
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  const defaultProps = {
    subtask: createMockSubtask(),
    parentTaskId: 'parent-task-1',
    index: 0,
    total: 3,
    onToggle: vi.fn(),
    onKeyboardReorder: vi.fn(),
  };

  describe('rendering', () => {
    it('renders subtask with title', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Test Subtask')).toBeInTheDocument();
    });

    it('renders drag handle when not disabled', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      expect(dragHandle).toBeInTheDocument();
    });

    it('renders checkbox for completion toggle', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeInTheDocument();
    });

    it('checkbox reflects completed state - uncompleted', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();
    });

    it('checkbox reflects completed state - completed', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} subtask={createMockSubtask({ completed: true })} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeChecked();
    });

    it('applies strikethrough style when completed', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} subtask={createMockSubtask({ completed: true })} />
        </TestWrapper>
      );

      const title = screen.getByText('Test Subtask');
      expect(title).toHaveClass('line-through');
    });
  });

  describe('drag handle', () => {
    it('drag handle is visible on each subtask when enabled', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} disabled={false} />
        </TestWrapper>
      );

      const dragHandle = screen.getByTestId('subtask-drag-handle-subtask-123');
      expect(dragHandle).toBeInTheDocument();
    });

    it('drag handle is hidden when disabled', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} disabled={true} />
        </TestWrapper>
      );

      const dragHandle = screen.queryByTestId('subtask-drag-handle-subtask-123');
      expect(dragHandle).not.toBeInTheDocument();
    });

    it('has accessible label on drag handle', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', {
        name: /drag to reorder subtask: test subtask/i,
      });
      expect(dragHandle).toBeInTheDocument();
    });

    it('has screen reader instructions for drag handle', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const instructions = screen.getByText(/press space to pick up/i);
      expect(instructions).toBeInTheDocument();
      expect(instructions).toHaveClass('sr-only');
    });
  });

  describe('keyboard reorder', () => {
    it('Shift+ArrowUp moves subtask up when not at first position', () => {
      const onKeyboardReorder = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem
            {...defaultProps}
            index={1}
            total={3}
            onKeyboardReorder={onKeyboardReorder}
          />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      fireEvent.keyDown(dragHandle, { key: 'ArrowUp', shiftKey: true });

      expect(onKeyboardReorder).toHaveBeenCalledWith(1, 0);
    });

    it('Shift+ArrowDown moves subtask down when not at last position', () => {
      const onKeyboardReorder = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem
            {...defaultProps}
            index={1}
            total={3}
            onKeyboardReorder={onKeyboardReorder}
          />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      fireEvent.keyDown(dragHandle, { key: 'ArrowDown', shiftKey: true });

      expect(onKeyboardReorder).toHaveBeenCalledWith(1, 2);
    });

    it('Shift+ArrowUp does nothing at first position (boundary)', () => {
      const onKeyboardReorder = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem
            {...defaultProps}
            index={0}
            total={3}
            onKeyboardReorder={onKeyboardReorder}
          />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      fireEvent.keyDown(dragHandle, { key: 'ArrowUp', shiftKey: true });

      expect(onKeyboardReorder).not.toHaveBeenCalled();
    });

    it('Shift+ArrowDown does nothing at last position (boundary)', () => {
      const onKeyboardReorder = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem
            {...defaultProps}
            index={2}
            total={3}
            onKeyboardReorder={onKeyboardReorder}
          />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      fireEvent.keyDown(dragHandle, { key: 'ArrowDown', shiftKey: true });

      expect(onKeyboardReorder).not.toHaveBeenCalled();
    });

    it('Arrow keys without Shift do not trigger reorder', () => {
      const onKeyboardReorder = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem
            {...defaultProps}
            index={1}
            total={3}
            onKeyboardReorder={onKeyboardReorder}
          />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      fireEvent.keyDown(dragHandle, { key: 'ArrowUp', shiftKey: false });
      fireEvent.keyDown(dragHandle, { key: 'ArrowDown', shiftKey: false });

      expect(onKeyboardReorder).not.toHaveBeenCalled();
    });

    it('does not call reorder when onKeyboardReorder is undefined', () => {
      const propsWithoutKeyboardReorder = {
        subtask: defaultProps.subtask,
        parentTaskId: defaultProps.parentTaskId,
        onToggle: defaultProps.onToggle,
        index: 1,
        total: 3,
        // onKeyboardReorder intentionally omitted
      };
      render(
        <TestWrapper>
          <SortableSubtaskItem {...propsWithoutKeyboardReorder} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder subtask/i });
      dragHandle.focus();

      // Should not throw
      expect(() => {
        fireEvent.keyDown(dragHandle, { key: 'ArrowUp', shiftKey: true });
      }).not.toThrow();
    });
  });

  describe('checkbox interaction', () => {
    it('calls onToggle when checkbox is clicked', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} onToggle={onToggle} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      expect(onToggle).toHaveBeenCalledWith('subtask-123', true);
    });

    it('checkbox remains interactive during potential drag', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeDisabled();
    });
  });

  describe('disabled prop', () => {
    it('hides drag handle when disabled', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} disabled={true} />
        </TestWrapper>
      );

      const dragHandle = screen.queryByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).not.toBeInTheDocument();
    });

    it('checkbox still works when drag is disabled', async () => {
      const user = userEvent.setup();
      const onToggle = vi.fn();
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} disabled={true} onToggle={onToggle} />
        </TestWrapper>
      );

      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      expect(onToggle).toHaveBeenCalled();
    });
  });

  describe('visual feedback', () => {
    it('applies dragging data attribute when isDragging (structure test)', () => {
      // Note: Testing actual drag state requires integration testing with dnd-kit
      // This test verifies the component structure is correct for handling drag state
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const item = screen.getByTestId('sortable-subtask-item-subtask-123');
      expect(item).toBeInTheDocument();
      // When not dragging, should not have data-dragging attribute
      expect(item).not.toHaveAttribute('data-dragging');
    });

    it('does not apply dragging class when not dragging', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const item = screen.getByTestId('sortable-subtask-item-subtask-123');
      expect(item).not.toHaveClass('opacity-50');
    });
  });

  describe('reduced motion support', () => {
    it('respects prefers-reduced-motion setting', () => {
      window.matchMedia = vi.fn((query: string) => {
        const matches = query === '(prefers-reduced-motion: reduce)';
        return createMockMediaQueryList(query, matches);
      });

      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      const item = screen.getByTestId('sortable-subtask-item-subtask-123');
      // When reduced motion is preferred, transition should be 'none'
      expect(item.style.transition).toBe('none');
    });
  });

  describe('children rendering', () => {
    it('renders custom children when provided', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps}>
            <span data-testid="custom-content">Custom Content</span>
          </SortableSubtaskItem>
        </TestWrapper>
      );

      expect(screen.getByTestId('custom-content')).toBeInTheDocument();
    });

    it('renders default title when no children provided', () => {
      render(
        <TestWrapper>
          <SortableSubtaskItem {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByText('Test Subtask')).toBeInTheDocument();
    });
  });
});
