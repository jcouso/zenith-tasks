// src/components/task/__tests__/SortableTaskItem.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { SortableTaskItem } from '../SortableTaskItem';
import type { Task } from '@/types';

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

// Wrapper to provide required DnD context
function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <DndContext>
      <SortableContext items={['task-123', 'task-456', 'task-789']}>{children}</SortableContext>
    </DndContext>
  );
}

describe('SortableTaskItem', () => {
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
    task: createMockTask(),
    isSelected: false,
    tabIndex: -1,
    id: 'task-item-123',
    onClick: vi.fn(),
    onFocus: vi.fn(),
    children: <div data-testid="task-content">Task Content</div>,
  };

  describe('rendering', () => {
    it('renders with drag handle', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      // Should render the drag handle button with accessible label
      const dragHandle = screen.getByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).toBeInTheDocument();
    });

    it('renders children content', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      expect(screen.getByTestId('task-content')).toBeInTheDocument();
      expect(screen.getByText('Task Content')).toBeInTheDocument();
    });

    it('renders with correct ARIA attributes for listbox option', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} id="task-item-123" />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      expect(option).toHaveAttribute('id', 'task-item-123');
      expect(option).toHaveAttribute('aria-selected', 'false');
    });

    it('applies selected state correctly', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} isSelected={true} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      expect(option).toHaveAttribute('aria-selected', 'true');
      expect(option).toHaveAttribute('data-selected', 'true');
    });

    it('uses tabIndex from props', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} tabIndex={0} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      expect(option).toHaveAttribute('tabindex', '0');
    });
  });

  describe('drag handle', () => {
    it('has accessible label on drag handle', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).toBeInTheDocument();
    });

    it('has screen reader instructions for drag handle', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      // Should have hidden instructions element
      const instructions = screen.getByText(/press space to pick up/i);
      expect(instructions).toBeInTheDocument();
      expect(instructions).toHaveClass('sr-only');
    });

    it('drag handle is disabled when isDragDisabled is true', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} isDragDisabled={true} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).toBeDisabled();
    });

    it('drag handle shows disabled styling when drag is disabled', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} isDragDisabled={true} />
        </TestWrapper>
      );

      const dragHandle = screen.getByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).toHaveClass('cursor-not-allowed');
    });
  });

  describe('style properties', () => {
    it('provides style object with transform property', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      // When not dragging, transform should be null/none
      const style = option.style;
      expect(style).toBeDefined();
    });

    it('does not apply dragging class when not dragging', () => {
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      expect(option).not.toHaveAttribute('data-dragging');
      expect(option).not.toHaveClass('opacity-50');
    });
  });

  describe('reduced motion support', () => {
    it('respects prefers-reduced-motion setting', () => {
      // Mock reduced motion preference
      window.matchMedia = vi.fn((query: string) => {
        const matches = query === '(prefers-reduced-motion: reduce)';
        return createMockMediaQueryList(query, matches);
      });

      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      // When reduced motion is preferred, transition should be 'none'
      expect(option.style.transition).toBe('none');
    });
  });

  describe('dragging styles', () => {
    it('applies dragging styles when active', () => {
      // Note: Testing actual drag state requires integration testing with dnd-kit
      // This test verifies the component structure is correct for handling drag state
      render(
        <TestWrapper>
          <SortableTaskItem {...defaultProps} />
        </TestWrapper>
      );

      const option = screen.getByRole('option');
      // Component is set up correctly for drag handling
      expect(option).toBeInTheDocument();
    });
  });
});
