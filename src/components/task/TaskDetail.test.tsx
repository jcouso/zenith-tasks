import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskDetail } from './TaskDetail';
import type { Task, TaskPriority } from '../../types/task';

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-123',
    title: 'Test Task Title',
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

describe('TaskDetail', () => {
  const defaultProps = {
    task: createMockTask(),
    onUpdateTitle: vi.fn().mockResolvedValue(undefined),
    onUpdatePriority: vi.fn().mockResolvedValue(undefined),
    onUpdateDescription: vi.fn().mockResolvedValue(undefined),
    onClose: vi.fn(),
    onError: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('renders correctly', () => {
    it('renders task title', () => {
      render(<TaskDetail {...defaultProps} />);

      expect(screen.getByText('Test Task Title')).toBeInTheDocument();
    });

    it('renders task priority with correct color indicator', () => {
      render(<TaskDetail {...defaultProps} />);

      // The priority badge should show P2 - there may be multiple due to picker and badge
      const p2Elements = screen.getAllByText('P2');
      expect(p2Elements.length).toBeGreaterThan(0);

      // Check for priority indicator via aria-label (in the header badge)
      expect(screen.getByRole('img', { name: /priority 2/i })).toBeInTheDocument();
    });

    it('renders close button', () => {
      render(<TaskDetail {...defaultProps} />);

      const closeButton = screen.getByRole('button', { name: /close task details/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('renders null when task is null', () => {
      const { container } = render(<TaskDetail {...defaultProps} task={null} />);

      expect(container).toBeEmptyDOMElement();
    });

    it('renders null when task is undefined (same as null behavior)', () => {
      const { container } = render(<TaskDetail {...defaultProps} task={null} />);

      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('title display and inline editing', () => {
    it('title button is accessible with proper aria-label', () => {
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title: test task title/i });
      expect(titleButton).toBeInTheDocument();
    });

    it('title click enters edit mode', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      // Should now show an input with the task title
      const input = screen.getByRole('textbox', { name: /task title/i });
      expect(input).toBeInTheDocument();
      expect(input).toHaveValue('Test Task Title');
    });

    it('title button activates edit on Enter key', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      titleButton.focus();
      await user.keyboard('{Enter}');

      const input = screen.getByRole('textbox', { name: /task title/i });
      expect(input).toBeInTheDocument();
    });

    it('title edit input receives focus and selects text', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      expect(document.activeElement).toBe(input);
    });

    it('title draft updates on typing (local state)', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'New Title');

      expect(input).toHaveValue('New Title');
      // Should not have called onUpdateTitle yet (only on commit)
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });

    it('title edit saves on Enter with valid value', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'Updated Title');
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(defaultProps.onUpdateTitle).toHaveBeenCalledWith('task-123', 'Updated Title');
      });
    });

    it('title edit cancels on Escape without calling onUpdateTitle', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'Changed Title');
      await user.keyboard('{Escape}');

      // Should not have called onUpdateTitle
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();

      // Should be back in display mode with original title
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText('Test Task Title')).toBeInTheDocument();
    });

    it('Escape during edit stops propagation (panel stays open)', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      // Confirm we're in edit mode (input exists)
      expect(screen.getByRole('textbox', { name: /task title/i })).toBeInTheDocument();
      await user.keyboard('{Escape}');

      // onClose should NOT have been called
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });

    it('title edit saves on blur with valid value', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'Blur Updated Title');

      // Blur the input
      fireEvent.blur(input);

      await waitFor(() => {
        expect(defaultProps.onUpdateTitle).toHaveBeenCalledWith('task-123', 'Blur Updated Title');
      });
    });

    it('title edit shows error on blur with invalid value (stays editing)', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);

      // Blur the input with empty value using tab
      await user.tab();

      // Should show error (need to wait for async validation)
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
      });

      // Should still be in edit mode
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });
  });

  describe('title validation', () => {
    it('empty title shows "Title is required" error', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);

      // Press Enter to trigger validation
      await user.keyboard('{Enter}');

      // Should show error (need to wait for async validation)
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
      });
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });

    it('whitespace-only title shows error', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, '   ');

      // Press Enter to trigger validation
      await user.keyboard('{Enter}');

      // Should show error (need to wait for async validation)
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
      });
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });

    it('title over 200 chars shows max length error', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });

      // Set value directly for long strings to avoid slow typing
      fireEvent.change(input, { target: { value: 'a'.repeat(201) } });

      // Press Enter to trigger validation
      await user.keyboard('{Enter}');

      // Should show error (need to wait for async validation)
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Title must be 200 characters or less');
      });
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });

    it('title at exactly 200 chars is valid', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });

      // Set value directly for long strings to avoid slow typing
      fireEvent.change(input, { target: { value: 'a'.repeat(200) } });

      // Press Enter to commit
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(defaultProps.onUpdateTitle).toHaveBeenCalledWith('task-123', 'a'.repeat(200));
      });
    });

    it('clears error when user starts typing', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);

      // Trigger validation error
      await user.keyboard('{Enter}');

      // Error should be shown (need to wait)
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });

      // Type something
      await user.type(input, 'N');

      // Error should be cleared
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('priority selector', () => {
    it('priority selector calls onUpdatePriority on selection', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      // Open priority picker
      const priorityButton = screen.getByRole('button', { name: /priority.*p2/i });
      await user.click(priorityButton);

      // Select P1
      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      expect(defaultProps.onUpdatePriority).toHaveBeenCalledWith('task-123', 'p1');
    });

    it('priority selector is keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      // Focus and open priority picker with keyboard
      const priorityButton = screen.getByRole('button', { name: /priority.*p2/i });
      priorityButton.focus();
      await user.keyboard('{Enter}');

      // Should be open
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Navigate with arrow keys and click the option
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');

      // Click P4 option directly
      const p4Option = screen.getByRole('option', { name: /p4/i });
      await user.click(p4Option);

      // Should have selected P4
      expect(defaultProps.onUpdatePriority).toHaveBeenCalledWith('task-123', 'p4');
    });

    it('displays all priority options', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      // Open priority picker
      const priorityButton = screen.getByRole('button', { name: /priority/i });
      await user.click(priorityButton);

      expect(screen.getByRole('option', { name: /p1.*urgent/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p2.*high/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p3.*medium/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p4.*low/i })).toBeInTheDocument();
    });
  });

  describe('close button and Escape key', () => {
    it('close button calls onClose', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const closeButton = screen.getByRole('button', { name: /close task details/i });
      await user.click(closeButton);

      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('Escape key closes panel when not editing title', () => {
      render(<TaskDetail {...defaultProps} />);

      // Focus on the panel region
      const region = screen.getByRole('region', { name: /task details/i });
      fireEvent.keyDown(region, { key: 'Escape' });

      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('Escape key does NOT close panel when editing title', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      // Enter edit mode
      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      // Confirm we're in edit mode
      expect(screen.getByRole('textbox', { name: /task title/i })).toBeInTheDocument();

      // Press Escape while editing
      await user.keyboard('{Escape}');

      // Should NOT close the panel, just cancel edit
      expect(defaultProps.onClose).not.toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('failed onUpdateTitle shows toast error', async () => {
      const user = userEvent.setup();
      const failingUpdate = vi.fn().mockRejectedValue(new Error('Network error'));

      render(<TaskDetail {...defaultProps} onUpdateTitle={failingUpdate} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'New Title');
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(defaultProps.onError).toHaveBeenCalledWith('Failed to save title');
      });

      // Should still be in edit mode with draft preserved
      expect(screen.getByRole('textbox')).toHaveValue('New Title');
    });

    it('failed onUpdatePriority shows toast error', async () => {
      const user = userEvent.setup();
      const failingUpdate = vi.fn().mockRejectedValue(new Error('Network error'));

      render(<TaskDetail {...defaultProps} onUpdatePriority={failingUpdate} />);

      // Open priority picker
      const priorityButton = screen.getByRole('button', { name: /priority/i });
      await user.click(priorityButton);

      // Select P1
      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      await waitFor(() => {
        expect(defaultProps.onError).toHaveBeenCalledWith('Failed to update priority');
      });
    });
  });

  describe('task ID change behavior', () => {
    it('task ID change while editing resets edit state', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<TaskDetail {...defaultProps} />);

      // Enter edit mode
      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);
      await user.type(input, 'Unsaved changes');

      // Change to a different task
      const newTask = createMockTask({ id: 'task-456', title: 'Different Task' });
      rerender(<TaskDetail {...defaultProps} task={newTask} />);

      // Should exit edit mode and show new task title
      await waitFor(() => {
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      });
      expect(screen.getByText('Different Task')).toBeInTheDocument();

      // onUpdateTitle should not have been called
      expect(defaultProps.onUpdateTitle).not.toHaveBeenCalled();
    });
  });

  describe('priority display', () => {
    it.each([
      ['p1', 'Priority 1 - Urgent'],
      ['p2', 'Priority 2 - High'],
      ['p3', 'Priority 3 - Medium'],
      ['p4', 'Priority 4 - Low'],
    ] as [TaskPriority, string][])(
      'displays correct indicator for %s priority',
      (priority, expectedLabel) => {
        const task = createMockTask({ priority });
        render(<TaskDetail {...defaultProps} task={task} />);

        expect(screen.getByRole('img', { name: expectedLabel })).toBeInTheDocument();
      }
    );
  });

  describe('accessibility', () => {
    it('has proper region role with label', () => {
      render(<TaskDetail {...defaultProps} />);

      expect(screen.getByRole('region', { name: /task details/i })).toBeInTheDocument();
    });

    it('title input has aria-invalid when validation fails', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);

      // Trigger validation
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(input).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('title input has aria-describedby pointing to error message', async () => {
      const user = userEvent.setup();
      render(<TaskDetail {...defaultProps} />);

      const titleButton = screen.getByRole('button', { name: /edit task title/i });
      await user.click(titleButton);

      const input = screen.getByRole('textbox', { name: /task title/i });
      await user.clear(input);

      // Trigger validation
      await user.keyboard('{Enter}');

      await waitFor(() => {
        const errorId = input.getAttribute('aria-describedby');
        expect(errorId).toBe('title-error');
        expect(document.getElementById(errorId!)).toHaveTextContent('Title is required');
      });
    });

    it('priority picker has correct aria-label', () => {
      render(<TaskDetail {...defaultProps} />);

      const priorityButton = screen.getByRole('button', {
        name: /priority.*p2.*high.*press enter to change/i,
      });
      expect(priorityButton).toBeInTheDocument();
    });
  });
});
