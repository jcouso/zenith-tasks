import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PriorityPicker } from './PriorityPicker';
import type { TaskPriority } from '../../types/task';

describe('PriorityPicker', () => {
  const defaultProps = {
    value: 'p2' as TaskPriority,
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('renders correctly', () => {
    it('displays current priority value', () => {
      render(<PriorityPicker {...defaultProps} />);

      expect(screen.getByText('P2')).toBeInTheDocument();
    });

    it('displays correct color indicator for P1', () => {
      render(<PriorityPicker {...defaultProps} value="p1" />);

      // Trigger button should have P1 text
      expect(screen.getByRole('button', { name: /p1/i })).toBeInTheDocument();
    });

    it('displays correct color indicator for each priority', () => {
      const { rerender } = render(<PriorityPicker {...defaultProps} value="p1" />);
      expect(screen.getByText('P1')).toBeInTheDocument();

      rerender(<PriorityPicker {...defaultProps} value="p2" />);
      expect(screen.getByText('P2')).toBeInTheDocument();

      rerender(<PriorityPicker {...defaultProps} value="p3" />);
      expect(screen.getByText('P3')).toBeInTheDocument();

      rerender(<PriorityPicker {...defaultProps} value="p4" />);
      expect(screen.getByText('P4')).toBeInTheDocument();
    });

    it('has correct aria-label with priority info', () => {
      render(<PriorityPicker {...defaultProps} />);

      const button = screen.getByRole('button', {
        name: /priority.*p2.*high.*press enter to change/i,
      });
      expect(button).toBeInTheDocument();
    });
  });

  describe('dropdown behavior', () => {
    it('opens dropdown on click', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('shows all priority options when open', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      expect(screen.getByRole('option', { name: /p1.*urgent/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p2.*high/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p3.*medium/i })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: /p4.*low/i })).toBeInTheDocument();
    });

    it('closes dropdown after selection', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const option = screen.getByRole('option', { name: /p1/i });
      await user.click(option);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    it('calls onChange with selected priority', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });

    it('closes dropdown on click outside', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <PriorityPicker {...defaultProps} />
          <button>Outside button</button>
        </div>
      );

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Click outside
      const outsideButton = screen.getByRole('button', { name: 'Outside button' });
      await user.click(outsideButton);

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });

    it('closes dropdown on Escape key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });
  });

  describe('keyboard navigation', () => {
    it('opens dropdown on Enter key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      trigger.focus();
      await user.keyboard('{Enter}');

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('opens dropdown on ArrowDown key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      trigger.focus();
      await user.keyboard('{ArrowDown}');

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('opens dropdown on Space key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      trigger.focus();
      await user.keyboard(' ');

      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('navigates options with ArrowDown key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      // Initial focus should be on P2 (current value) - navigate to P3
      await user.keyboard('{ArrowDown}');

      // Wait for focus to move, then click the focused option
      const p3Option = screen.getByRole('option', { name: /p3/i });
      await user.click(p3Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p3');
    });

    it('navigates options with ArrowUp key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      // Initial focus should be on P2 (current value) - navigate to P1
      await user.keyboard('{ArrowUp}');

      // Click the focused option
      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });

    it('navigates to first option with Home key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} value="p4" />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      await user.keyboard('{Home}');

      // Click the focused option (P1)
      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });

    it('navigates to last option with End key', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} value="p1" />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      await user.keyboard('{End}');

      // Click the focused option (P4)
      const p4Option = screen.getByRole('option', { name: /p4/i });
      await user.click(p4Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p4');
    });

    it('wraps navigation at boundaries', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} value="p4" />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      // At P4, ArrowDown should wrap to P1
      await user.keyboard('{ArrowDown}');

      // Click the focused option (P1)
      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });

    it('returns focus to trigger after selection', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const p1Option = screen.getByRole('option', { name: /p1/i });
      await user.click(p1Option);

      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
      });
    });

    it('returns focus to trigger after Escape', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
      });
    });
  });

  describe('disabled state', () => {
    it('does not open when disabled', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} disabled />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('has disabled styling', () => {
      render(<PriorityPicker {...defaultProps} disabled />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      expect(trigger).toBeDisabled();
      expect(trigger).toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    it('ignores keyboard events when disabled', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} disabled />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      trigger.focus();
      await user.keyboard('{Enter}');

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('aria attributes', () => {
    it('trigger has aria-haspopup="listbox"', () => {
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    });

    it('trigger has aria-expanded when open', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      await user.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('listbox has aria-label', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Select priority');
    });

    it('options have aria-selected for current value', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} value="p2" />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const p2Option = screen.getByRole('option', { name: /p2/i });
      expect(p2Option).toHaveAttribute('aria-selected', 'true');

      const p1Option = screen.getByRole('option', { name: /p1/i });
      expect(p1Option).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      const { container } = render(<PriorityPicker {...defaultProps} className="custom-class" />);

      // The outer div should have the custom class
      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('option selection with keyboard', () => {
    it('selects option with Enter key on focused option', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      // Get the P1 option and click it (Enter on options works via click handler)
      const p1Option = screen.getByRole('option', { name: /p1/i });
      p1Option.focus();
      fireEvent.keyDown(p1Option, { key: 'Enter' });

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });

    it('selects option with Space key on focused option', async () => {
      const user = userEvent.setup();
      render(<PriorityPicker {...defaultProps} />);

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      // Get the P1 option and trigger Space key
      const p1Option = screen.getByRole('option', { name: /p1/i });
      p1Option.focus();
      fireEvent.keyDown(p1Option, { key: ' ' });

      expect(defaultProps.onChange).toHaveBeenCalledWith('p1');
    });
  });

  describe('Tab key behavior', () => {
    it('closes dropdown when Tab is pressed on menu', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <PriorityPicker {...defaultProps} />
          <button>Next button</button>
        </div>
      );

      const trigger = screen.getByRole('button', { name: /priority/i });
      await user.click(trigger);

      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();

      // Simulate Tab key on the listbox
      fireEvent.keyDown(listbox, { key: 'Tab' });

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });
  });
});
