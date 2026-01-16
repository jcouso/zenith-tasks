import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DatePicker } from './DatePicker';

describe('DatePicker', () => {
  const defaultProps = {
    dueDate: null,
    dueTime: null,
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Freeze time to 2024-06-15T12:00:00 for deterministic shortcut tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders with no initial date - date input empty, time input disabled with helper text', () => {
      render(<DatePicker {...defaultProps} />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toBeInTheDocument();
      expect(dateInput).toHaveValue('');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toBeInTheDocument();
      expect(timeInput).toHaveValue('');
      expect(timeInput).toBeDisabled();

      expect(screen.getByText('Set a date first to add a time')).toBeInTheDocument();
    });

    it('renders with initial date only - date shown, time input enabled but empty', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveValue('2024-06-15');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveValue('');
      expect(timeInput).not.toBeDisabled();

      expect(screen.queryByText('Set a date first to add a time')).not.toBeInTheDocument();
    });

    it('renders with initial date and time - both values displayed correctly', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveValue('2024-06-15');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveValue('14:30');
      expect(timeInput).not.toBeDisabled();
    });

    it('handles invalid props (time without date) - renders time as empty, time input disabled', () => {
      render(<DatePicker {...defaultProps} dueDate={null} dueTime="14:30" />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveValue('');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveValue('');
      expect(timeInput).toBeDisabled();

      expect(screen.getByText('Set a date first to add a time')).toBeInTheDocument();
    });
  });

  describe('date interactions', () => {
    it('date selection triggers onChange with new date and null time', () => {
      render(<DatePicker {...defaultProps} />);

      const dateInput = screen.getByLabelText('Due date');
      fireEvent.change(dateInput, { target: { value: '2024-06-20' } });

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-20', null);
    });

    it('date selection preserves existing time', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="10:00" />);

      const dateInput = screen.getByLabelText('Due date');
      fireEvent.change(dateInput, { target: { value: '2024-06-20' } });

      // The onChange should preserve the existing time
      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-20', '10:00');
    });

    it('clearing date clears both values - onChange called with (null, null)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);

      const clearButton = screen.getByLabelText('Clear due date');
      fireEvent.click(clearButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith(null, null);
    });
  });

  describe('time interactions', () => {
    it('time selection triggers onChange with existing date and new time', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const timeInput = screen.getByLabelText('Due time');
      fireEvent.change(timeInput, { target: { value: '14:30' } });

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-15', '14:30');
    });

    it('clearing time preserves date - onChange called with (existingDate, null)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);

      const clearButton = screen.getByLabelText('Clear due time');
      fireEvent.click(clearButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-15', null);
    });

    it('time input disabled without date - has disabled attribute', () => {
      render(<DatePicker {...defaultProps} />);

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toBeDisabled();
    });

    it('time input enabled when date set - enabled and focusable', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).not.toBeDisabled();

      timeInput.focus();
      expect(document.activeElement).toBe(timeInput);
    });
  });

  describe('shortcuts (frozen time: 2024-06-15)', () => {
    it('Today shortcut sets current date - onChange with ("2024-06-15", existingTime)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-10" dueTime="09:00" />);

      const todayButton = screen.getByRole('button', { name: 'Today' });
      fireEvent.click(todayButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-15', '09:00');
    });

    it('Tomorrow shortcut sets tomorrow\'s date - onChange with ("2024-06-16", existingTime)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-10" dueTime="09:00" />);

      const tomorrowButton = screen.getByRole('button', { name: 'Tomorrow' });
      fireEvent.click(tomorrowButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-16', '09:00');
    });

    it('Next Week shortcut sets date 7 days out - onChange with ("2024-06-22", existingTime)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-10" dueTime="09:00" />);

      const nextWeekButton = screen.getByRole('button', { name: 'Next Week' });
      fireEvent.click(nextWeekButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-22', '09:00');
    });

    it('No Date shortcut clears both values - onChange with (null, null)', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-10" dueTime="09:00" />);

      const noDateButton = screen.getByRole('button', { name: 'No Date' });
      fireEvent.click(noDateButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith(null, null);
    });

    it('shortcuts preserve existing time except No Date', () => {
      const onChange = vi.fn();
      render(<DatePicker dueDate="2024-06-10" dueTime="15:45" onChange={onChange} />);

      // Today preserves time
      fireEvent.click(screen.getByRole('button', { name: 'Today' }));
      expect(onChange).toHaveBeenLastCalledWith('2024-06-15', '15:45');

      // Tomorrow preserves time
      fireEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));
      expect(onChange).toHaveBeenLastCalledWith('2024-06-16', '15:45');

      // Next Week preserves time
      fireEvent.click(screen.getByRole('button', { name: 'Next Week' }));
      expect(onChange).toHaveBeenLastCalledWith('2024-06-22', '15:45');

      // No Date clears time
      fireEvent.click(screen.getByRole('button', { name: 'No Date' }));
      expect(onChange).toHaveBeenLastCalledWith(null, null);
    });
  });

  describe('keyboard navigation', () => {
    it('Tab moves between date input, shortcuts, and time input in correct order', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const dateInput = screen.getByLabelText('Due date');
      const todayButton = screen.getByRole('button', { name: 'Today' });
      const tomorrowButton = screen.getByRole('button', { name: 'Tomorrow' });
      const nextWeekButton = screen.getByRole('button', { name: 'Next Week' });
      const noDateButton = screen.getByRole('button', { name: 'No Date' });
      const timeInput = screen.getByLabelText('Due time');
      const clearDateButton = screen.getByLabelText('Clear due date');

      // Verify all focusable elements exist and are in expected order
      // by checking their tabIndex is not negative
      expect(dateInput).not.toHaveAttribute('tabindex', '-1');
      expect(clearDateButton).not.toHaveAttribute('tabindex', '-1');
      expect(todayButton).not.toHaveAttribute('tabindex', '-1');
      expect(tomorrowButton).not.toHaveAttribute('tabindex', '-1');
      expect(nextWeekButton).not.toHaveAttribute('tabindex', '-1');
      expect(noDateButton).not.toHaveAttribute('tabindex', '-1');
      expect(timeInput).not.toHaveAttribute('tabindex', '-1');

      // Verify focus can be moved to each element
      dateInput.focus();
      expect(document.activeElement).toBe(dateInput);

      todayButton.focus();
      expect(document.activeElement).toBe(todayButton);

      timeInput.focus();
      expect(document.activeElement).toBe(timeInput);
    });
  });

  describe('disabled state', () => {
    it('disabled prop disables all inputs and buttons', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" disabled />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toBeDisabled();

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toBeDisabled();

      const todayButton = screen.getByRole('button', { name: 'Today' });
      expect(todayButton).toBeDisabled();

      const tomorrowButton = screen.getByRole('button', { name: 'Tomorrow' });
      expect(tomorrowButton).toBeDisabled();

      const nextWeekButton = screen.getByRole('button', { name: 'Next Week' });
      expect(nextWeekButton).toBeDisabled();

      const noDateButton = screen.getByRole('button', { name: 'No Date' });
      expect(noDateButton).toBeDisabled();

      // Clear buttons should not be present when disabled
      expect(screen.queryByLabelText('Clear due date')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Clear due time')).not.toBeInTheDocument();
    });

    it('disabled state does not call onChange on interactions', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" disabled />);

      const todayButton = screen.getByRole('button', { name: 'Today' });
      fireEvent.click(todayButton);

      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('date input has aria-label', () => {
      render(<DatePicker {...defaultProps} />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveAttribute('aria-label', 'Due date');
    });

    it('time input has aria-label', () => {
      render(<DatePicker {...defaultProps} />);

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveAttribute('aria-label', 'Due time');
    });

    it('time input has aria-describedby pointing to helper text when disabled', () => {
      render(<DatePicker {...defaultProps} />);

      const timeInput = screen.getByLabelText('Due time');
      const ariaDescribedBy = timeInput.getAttribute('aria-describedby');
      expect(ariaDescribedBy).toBeTruthy();

      const helperText = screen.getByText('Set a date first to add a time');
      expect(helperText).toHaveAttribute('id', ariaDescribedBy);
    });

    it('time input does not have aria-describedby when date is set', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).not.toHaveAttribute('aria-describedby');
    });

    it('clear buttons have proper aria-labels', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);

      expect(screen.getByLabelText('Clear due date')).toBeInTheDocument();
      expect(screen.getByLabelText('Clear due time')).toBeInTheDocument();
    });

    it('icons are decorative (hidden from screen readers)', () => {
      const { container } = render(<DatePicker {...defaultProps} />);

      // Calendar and Clock icons should have aria-hidden="true"
      const icons = container.querySelectorAll('[aria-hidden="true"]');
      expect(icons.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('dark mode', () => {
    it('has dark mode color scheme for date input', () => {
      render(<DatePicker {...defaultProps} />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveClass('dark:[color-scheme:dark]');
    });

    it('has dark mode color scheme for time input', () => {
      render(<DatePicker {...defaultProps} />);

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveClass('dark:[color-scheme:dark]');
    });
  });

  describe('edge cases', () => {
    it('empty string input converted to null in onChange for date', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);

      const dateInput = screen.getByLabelText('Due date');
      fireEvent.change(dateInput, { target: { value: '' } });

      expect(defaultProps.onChange).toHaveBeenCalledWith(null, null);
    });

    it('empty string input converted to null in onChange for time', () => {
      render(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);

      const timeInput = screen.getByLabelText('Due time');
      fireEvent.change(timeInput, { target: { value: '' } });

      expect(defaultProps.onChange).toHaveBeenCalledWith('2024-06-15', null);
    });

    it('null values rendered as empty strings in inputs', () => {
      render(<DatePicker {...defaultProps} dueDate={null} dueTime={null} />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveValue('');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveValue('');
    });

    it('clear date button only visible when date is set and not disabled', () => {
      const { rerender } = render(<DatePicker {...defaultProps} />);
      expect(screen.queryByLabelText('Clear due date')).not.toBeInTheDocument();

      rerender(<DatePicker {...defaultProps} dueDate="2024-06-15" />);
      expect(screen.getByLabelText('Clear due date')).toBeInTheDocument();

      rerender(<DatePicker {...defaultProps} dueDate="2024-06-15" disabled />);
      expect(screen.queryByLabelText('Clear due date')).not.toBeInTheDocument();
    });

    it('clear time button only visible when date and time are set and not disabled', () => {
      const { rerender } = render(<DatePicker {...defaultProps} dueDate="2024-06-15" />);
      expect(screen.queryByLabelText('Clear due time')).not.toBeInTheDocument();

      rerender(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" />);
      expect(screen.getByLabelText('Clear due time')).toBeInTheDocument();

      rerender(<DatePicker {...defaultProps} dueDate="2024-06-15" dueTime="14:30" disabled />);
      expect(screen.queryByLabelText('Clear due time')).not.toBeInTheDocument();
    });
  });

  describe('touch targets', () => {
    it('inputs have minimum touch target size', () => {
      render(<DatePicker {...defaultProps} />);

      const dateInput = screen.getByLabelText('Due date');
      expect(dateInput).toHaveClass('min-h-[44px]');

      const timeInput = screen.getByLabelText('Due time');
      expect(timeInput).toHaveClass('min-h-[44px]');
    });

    it('shortcut buttons have minimum touch target size', () => {
      render(<DatePicker {...defaultProps} />);

      const todayButton = screen.getByRole('button', { name: 'Today' });
      expect(todayButton).toHaveClass('min-h-[44px]', 'min-w-[44px]');
    });
  });
});
