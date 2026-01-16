import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TaskPriority } from './TaskPriority';

describe('TaskPriority', () => {
  describe('renders priority indicators correctly', () => {
    it('renders P1 priority with red indicator', () => {
      render(<TaskPriority priority="p1" />);

      const indicator = screen.getByRole('img', { name: /priority 1/i });
      expect(indicator).toBeInTheDocument();

      // Check that the dot has the correct color class
      const dot = indicator.querySelector('span[aria-hidden="true"]');
      expect(dot).toHaveClass('bg-red-500');
    });

    it('renders P2 priority with orange indicator', () => {
      render(<TaskPriority priority="p2" />);

      const indicator = screen.getByRole('img', { name: /priority 2/i });
      expect(indicator).toBeInTheDocument();

      const dot = indicator.querySelector('span[aria-hidden="true"]');
      expect(dot).toHaveClass('bg-orange-500');
    });

    it('renders P3 priority with blue indicator', () => {
      render(<TaskPriority priority="p3" />);

      const indicator = screen.getByRole('img', { name: /priority 3/i });
      expect(indicator).toBeInTheDocument();

      const dot = indicator.querySelector('span[aria-hidden="true"]');
      expect(dot).toHaveClass('bg-blue-500');
    });

    it('renders P4 priority with gray indicator', () => {
      render(<TaskPriority priority="p4" />);

      const indicator = screen.getByRole('img', { name: /priority 4/i });
      expect(indicator).toBeInTheDocument();

      const dot = indicator.querySelector('span[aria-hidden="true"]');
      expect(dot).toHaveClass('bg-gray-400');
    });
  });

  describe('accessible labels', () => {
    it('has accessible label for P1 (Urgent)', () => {
      render(<TaskPriority priority="p1" />);
      expect(screen.getByRole('img', { name: 'Priority 1 - Urgent' })).toBeInTheDocument();
    });

    it('has accessible label for P2 (High)', () => {
      render(<TaskPriority priority="p2" />);
      expect(screen.getByRole('img', { name: 'Priority 2 - High' })).toBeInTheDocument();
    });

    it('has accessible label for P3 (Medium)', () => {
      render(<TaskPriority priority="p3" />);
      expect(screen.getByRole('img', { name: 'Priority 3 - Medium' })).toBeInTheDocument();
    });

    it('has accessible label for P4 (Low)', () => {
      render(<TaskPriority priority="p4" />);
      expect(screen.getByRole('img', { name: 'Priority 4 - Low' })).toBeInTheDocument();
    });
  });

  describe('showLabel prop', () => {
    it('does not show label text by default', () => {
      render(<TaskPriority priority="p1" />);
      expect(screen.queryByText('P1')).not.toBeInTheDocument();
    });

    it('shows label text when showLabel is true', () => {
      render(<TaskPriority priority="p1" showLabel />);
      expect(screen.getByText('P1')).toBeInTheDocument();
    });

    it('shows correct label text for each priority', () => {
      const { rerender } = render(<TaskPriority priority="p1" showLabel />);
      expect(screen.getByText('P1')).toBeInTheDocument();

      rerender(<TaskPriority priority="p2" showLabel />);
      expect(screen.getByText('P2')).toBeInTheDocument();

      rerender(<TaskPriority priority="p3" showLabel />);
      expect(screen.getByText('P3')).toBeInTheDocument();

      rerender(<TaskPriority priority="p4" showLabel />);
      expect(screen.getByText('P4')).toBeInTheDocument();
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      render(<TaskPriority priority="p1" className="custom-class" />);

      const indicator = screen.getByRole('img');
      expect(indicator).toHaveClass('custom-class');
    });
  });
});
