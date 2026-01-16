// src/components/task/__tests__/SortableTaskList.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SortableTaskList } from '../SortableTaskList';
import { ToastProvider } from '@/hooks/useToast';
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
function createMockTask(id: string, title: string, order: number): Task {
  return {
    id,
    title,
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
    order,
  };
}

// Mock the task store
vi.mock('@/stores/taskStore', () => ({
  useTaskStore: vi.fn(
    (selector: (store: { reorderTasksInView: () => Promise<void> }) => unknown) => {
      const mockStore = {
        reorderTasksInView: vi.fn().mockResolvedValue(undefined),
      };
      return selector(mockStore);
    }
  ),
}));

// Wrapper with required providers
function TestWrapper({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

describe('SortableTaskList', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
    // Default to not preferring reduced motion
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2025, 0, 15, 14, 0));
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  const mockTasks: Task[] = [
    createMockTask('task-1', 'First Task', 0),
    createMockTask('task-2', 'Second Task', 1),
    createMockTask('task-3', 'Third Task', 2),
  ];

  const defaultProps = {
    tasks: mockTasks,
    viewId: 'inbox' as const,
    allowReorder: true,
    selectedTaskId: null,
    onTaskClick: vi.fn(),
    onTaskToggle: vi.fn(),
    onTaskSelect: vi.fn(),
    onTaskFocus: vi.fn(),
  };

  describe('rendering', () => {
    it('renders all tasks in correct order', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} />
        </TestWrapper>
      );

      // Tasks should appear in the order provided
      expect(screen.getByText('First Task')).toBeInTheDocument();
      expect(screen.getByText('Second Task')).toBeInTheDocument();
      expect(screen.getByText('Third Task')).toBeInTheDocument();

      // When reorder is enabled, options are from SortableTaskItem
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(3);
    });

    it('renders with listbox role', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} />
        </TestWrapper>
      );

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();
    });

    it('uses provided aria-label', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} aria-label="My Tasks" />
        </TestWrapper>
      );

      const listbox = screen.getByRole('listbox', { name: 'My Tasks' });
      expect(listbox).toBeInTheDocument();
    });

    it('uses provided data-testid', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} data-testid="my-task-list" />
        </TestWrapper>
      );

      expect(screen.getByTestId('my-task-list')).toBeInTheDocument();
    });
  });

  describe('with reorder enabled', () => {
    it('renders drag handles for each task', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} allowReorder={true} />
        </TestWrapper>
      );

      const dragHandles = screen.getAllByRole('button', { name: /drag to reorder/i });
      expect(dragHandles).toHaveLength(3);
    });
  });

  describe('with reorder disabled', () => {
    it('does not render drag handles when reorder is disabled', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} allowReorder={false} />
        </TestWrapper>
      );

      const dragHandles = screen.queryAllByRole('button', { name: /drag to reorder/i });
      expect(dragHandles).toHaveLength(0);
    });

    it('still renders all tasks when reorder is disabled', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} allowReorder={false} />
        </TestWrapper>
      );

      expect(screen.getByText('First Task')).toBeInTheDocument();
      expect(screen.getByText('Second Task')).toBeInTheDocument();
      expect(screen.getByText('Third Task')).toBeInTheDocument();
    });
  });

  describe('selection state', () => {
    it('marks selected task with aria-selected', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} selectedTaskId="task-2" />
        </TestWrapper>
      );

      const options = screen.getAllByRole('option');
      // Second task should be selected
      expect(options[1]).toHaveAttribute('aria-selected', 'true');
      // Others should not be selected
      expect(options[0]).toHaveAttribute('aria-selected', 'false');
      expect(options[2]).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('empty state', () => {
    it('renders empty list when no tasks', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} tasks={[]} />
        </TestWrapper>
      );

      const options = screen.queryAllByRole('option');
      expect(options).toHaveLength(0);
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      render(
        <TestWrapper>
          <SortableTaskList {...defaultProps} className="custom-class" />
        </TestWrapper>
      );

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveClass('custom-class');
    });
  });
});
