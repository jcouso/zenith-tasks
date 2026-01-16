import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TaskDueDate } from './TaskDueDate';

describe('TaskDueDate', () => {
  // Mock the current date for consistent testing
  const mockNow = new Date(2025, 0, 15, 14, 0); // Jan 15, 2025 at 2:00 PM

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(mockNow);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('renders formatted dates correctly', () => {
    it('renders "Today" for today\'s date', () => {
      render(<TaskDueDate dueDate="2025-01-15" isOverdue={false} />);
      expect(screen.getByText('Today')).toBeInTheDocument();
    });

    it('renders "Tomorrow" for tomorrow\'s date', () => {
      render(<TaskDueDate dueDate="2025-01-16" isOverdue={false} />);
      expect(screen.getByText('Tomorrow')).toBeInTheDocument();
    });

    it('renders formatted date for other dates', () => {
      render(<TaskDueDate dueDate="2025-01-20" isOverdue={false} />);
      // Should show "Mon, Jan 20" format
      expect(screen.getByText(/Jan 20/)).toBeInTheDocument();
    });
  });

  describe('displays time when provided', () => {
    it("shows time with today's date", () => {
      render(<TaskDueDate dueDate="2025-01-15" dueTime="14:30" isOverdue={false} />);
      // Should show "Today at 2:30 PM"
      expect(screen.getByText(/Today at 2:30 PM/)).toBeInTheDocument();
    });

    it('shows time with future date', () => {
      render(<TaskDueDate dueDate="2025-01-20" dueTime="09:00" isOverdue={false} />);
      expect(screen.getByText(/at 9:00 AM/)).toBeInTheDocument();
    });
  });

  describe('overdue styling', () => {
    it('applies danger styling when isOverdue is true', () => {
      const { container } = render(<TaskDueDate dueDate="2025-01-14" isOverdue={true} />);

      // The outer span should have the overdue styling and data attribute
      const dateElement = container.firstChild as HTMLElement;
      expect(dateElement).toHaveAttribute('data-overdue', 'true');
      expect(dateElement).toHaveClass('text-red-600');
    });

    it('does not apply danger styling when isOverdue is false', () => {
      const { container } = render(<TaskDueDate dueDate="2025-01-16" isOverdue={false} />);

      const dateElement = container.firstChild as HTMLElement;
      expect(dateElement).not.toHaveAttribute('data-overdue');
      expect(dateElement).not.toHaveClass('text-red-600');
    });
  });

  describe('handles missing or null values', () => {
    it('returns null for null dueDate', () => {
      const { container } = render(<TaskDueDate dueDate={null} isOverdue={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('returns null for undefined dueDate', () => {
      const { container } = render(<TaskDueDate dueDate={undefined} isOverdue={false} />);
      expect(container.firstChild).toBeNull();
    });

    it('handles null dueTime gracefully', () => {
      render(<TaskDueDate dueDate="2025-01-15" dueTime={null} isOverdue={false} />);
      expect(screen.getByText('Today')).toBeInTheDocument();
      expect(screen.queryByText(/at/)).not.toBeInTheDocument();
    });
  });

  describe('calendar icon', () => {
    it('renders a calendar icon', () => {
      render(<TaskDueDate dueDate="2025-01-15" isOverdue={false} />);
      // The Icon component renders an SVG
      const svgElement = document.querySelector('svg');
      expect(svgElement).toBeInTheDocument();
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      const { container } = render(
        <TaskDueDate dueDate="2025-01-15" isOverdue={false} className="custom-class" />
      );

      const dateElement = container.firstChild as HTMLElement;
      expect(dateElement).toHaveClass('custom-class');
    });
  });
});
