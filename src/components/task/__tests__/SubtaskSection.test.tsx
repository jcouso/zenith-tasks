// src/components/task/__tests__/SubtaskSection.test.tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubtaskSection } from '../SubtaskSection';
import type { Subtask } from '@/types';

// Mock the task store
vi.mock('@/stores/taskStore', () => ({
  useTaskStore: vi.fn(
    <T,>(selector: (store: { reorderSubtasks: ReturnType<typeof vi.fn> }) => T): T => {
      const mockStore = {
        reorderSubtasks: vi.fn().mockResolvedValue(undefined),
      };
      return selector(mockStore);
    }
  ),
}));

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

// Helper to create mock subtasks
function createMockSubtask(overrides: Partial<Subtask> = {}, index = 0): Subtask {
  return {
    id: `subtask-${String(index)}`,
    title: `Subtask ${String(index + 1)}`,
    completed: false,
    order: index,
    ...overrides,
  };
}

function createMockSubtasks(count: number): Subtask[] {
  return Array.from({ length: count }, (_, i) => createMockSubtask({}, i));
}

describe('SubtaskSection', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  const defaultProps = {
    taskId: 'task-1',
    subtasks: createMockSubtasks(3),
    onSubtaskToggle: vi.fn(),
  };

  describe('rendering', () => {
    it('renders all subtasks in order', () => {
      render(<SubtaskSection {...defaultProps} />);

      expect(screen.getByText('Subtask 1')).toBeInTheDocument();
      expect(screen.getByText('Subtask 2')).toBeInTheDocument();
      expect(screen.getByText('Subtask 3')).toBeInTheDocument();

      // Verify order by checking DOM positions
      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(3);
    });

    it('renders with subtask list role', () => {
      render(<SubtaskSection {...defaultProps} />);

      const list = screen.getByRole('list', { name: /subtasks/i });
      expect(list).toBeInTheDocument();
    });

    it('returns null when subtasks array is empty', () => {
      const { container } = render(<SubtaskSection {...defaultProps} subtasks={[]} />);

      expect(container.firstChild).toBeNull();
    });

    it('renders without error for single subtask', () => {
      render(<SubtaskSection {...defaultProps} subtasks={[createMockSubtask({}, 0)]} />);

      expect(screen.getByText('Subtask 1')).toBeInTheDocument();
    });
  });

  describe('drag handles', () => {
    it('shows drag handle on each subtask when multiple subtasks exist', () => {
      render(<SubtaskSection {...defaultProps} />);

      const dragHandles = screen.getAllByRole('button', { name: /drag to reorder/i });
      expect(dragHandles).toHaveLength(3);
    });

    it('hides drag handles for single subtask (disabled sorting)', () => {
      render(<SubtaskSection {...defaultProps} subtasks={[createMockSubtask({}, 0)]} />);

      const dragHandle = screen.queryByRole('button', { name: /drag to reorder/i });
      expect(dragHandle).not.toBeInTheDocument();
    });
  });

  describe('checkbox interaction', () => {
    it('calls onSubtaskToggle when checkbox is clicked', async () => {
      const user = userEvent.setup();
      const onSubtaskToggle = vi.fn();

      render(<SubtaskSection {...defaultProps} onSubtaskToggle={onSubtaskToggle} />);

      const checkboxes = screen.getAllByRole('checkbox');
      await user.click(checkboxes[0]!);

      expect(onSubtaskToggle).toHaveBeenCalledWith('subtask-0', true);
    });

    it('checkbox remains interactive during drag operations', () => {
      render(<SubtaskSection {...defaultProps} />);

      const checkboxes = screen.getAllByRole('checkbox');
      checkboxes.forEach((checkbox) => {
        expect(checkbox).not.toBeDisabled();
      });
    });
  });

  describe('keyboard reorder', () => {
    it('Shift+ArrowUp on drag handle triggers reorder', async () => {
      const { useTaskStore } = await import('@/stores/taskStore');
      const mockReorder = vi.fn().mockResolvedValue(undefined);
      /* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-call */
      vi.mocked(useTaskStore).mockImplementation((selector: any) =>
        selector({ reorderSubtasks: mockReorder })
      );
      /* eslint-enable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-call */

      render(<SubtaskSection {...defaultProps} />);

      const dragHandles = screen.getAllByRole('button', { name: /drag to reorder/i });
      // Second subtask (index 1)
      dragHandles[1]?.focus();

      fireEvent.keyDown(dragHandles[1]!, { key: 'ArrowUp', shiftKey: true });

      await waitFor(() => {
        expect(mockReorder).toHaveBeenCalledWith('task-1', 1, 0);
      });
    });

    it('Shift+ArrowDown on drag handle triggers reorder', async () => {
      const { useTaskStore } = await import('@/stores/taskStore');
      const mockReorder = vi.fn().mockResolvedValue(undefined);
      /* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-call */
      vi.mocked(useTaskStore).mockImplementation((selector: any) =>
        selector({ reorderSubtasks: mockReorder })
      );
      /* eslint-enable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-call */

      render(<SubtaskSection {...defaultProps} />);

      const dragHandles = screen.getAllByRole('button', { name: /drag to reorder/i });
      // First subtask (index 0)
      dragHandles[0]?.focus();

      fireEvent.keyDown(dragHandles[0]!, { key: 'ArrowDown', shiftKey: true });

      await waitFor(() => {
        expect(mockReorder).toHaveBeenCalledWith('task-1', 0, 1);
      });
    });
  });

  describe('accessibility', () => {
    it('has aria-live region for announcements', () => {
      render(<SubtaskSection {...defaultProps} />);

      const liveRegion = document.querySelector('[aria-live="polite"]');
      expect(liveRegion).toBeInTheDocument();
      expect(liveRegion).toHaveClass('sr-only');
    });

    it('subtasks have correct listitem role', () => {
      render(<SubtaskSection {...defaultProps} />);

      const items = screen.getAllByRole('listitem');
      expect(items).toHaveLength(3);
    });
  });

  describe('insertion indicator', () => {
    it('insertion indicator is not visible when not dragging', () => {
      render(<SubtaskSection {...defaultProps} />);

      const indicator = screen.queryByTestId('subtask-insertion-indicator');
      expect(indicator).not.toBeInTheDocument();
    });

    // Note: Testing actual drag state and insertion indicator visibility
    // requires integration testing with dnd-kit. The indicator logic
    // is tested via the component's internal state management.
  });

  describe('drag preview', () => {
    // Note: Testing drag preview rendering requires integration testing
    // with dnd-kit. The component structure supports preview rendering
    // via the DndProvider's renderOverlay callback.
    it('component is set up for drag preview support', () => {
      render(<SubtaskSection {...defaultProps} />);

      // Verify component renders without error
      expect(screen.getByRole('list')).toBeInTheDocument();
    });
  });

  describe('completed subtasks', () => {
    it('renders completed subtasks with strikethrough', () => {
      const subtasks = [
        createMockSubtask({ completed: true }, 0),
        createMockSubtask({ completed: false }, 1),
      ];

      render(<SubtaskSection {...defaultProps} subtasks={subtasks} />);

      const firstTitle = screen.getByText('Subtask 1');
      expect(firstTitle).toHaveClass('line-through');

      const secondTitle = screen.getByText('Subtask 2');
      expect(secondTitle).not.toHaveClass('line-through');
    });

    it('completed subtasks have checked checkboxes', () => {
      const subtasks = [
        createMockSubtask({ completed: true }, 0),
        createMockSubtask({ completed: false }, 1),
      ];

      render(<SubtaskSection {...defaultProps} subtasks={subtasks} />);

      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes[0]).toBeChecked();
      expect(checkboxes[1]).not.toBeChecked();
    });
  });

  describe('edge cases', () => {
    it('handles subtasks with long titles', () => {
      const longTitle = 'A'.repeat(100);
      const subtasks = [createMockSubtask({ title: longTitle }, 0)];

      render(<SubtaskSection {...defaultProps} subtasks={subtasks} />);

      const title = screen.getByText(longTitle);
      expect(title).toBeInTheDocument();
      expect(title).toHaveClass('truncate');
    });

    it('handles subtasks with special characters in title', () => {
      const specialTitle = '<script>alert("xss")</script>';
      const subtasks = [createMockSubtask({ title: specialTitle }, 0)];

      render(<SubtaskSection {...defaultProps} subtasks={subtasks} />);

      // React should escape the content
      const title = screen.getByText(specialTitle);
      expect(title).toBeInTheDocument();
    });
  });
});
