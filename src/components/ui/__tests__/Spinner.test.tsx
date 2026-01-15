import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { Spinner } from '../Spinner';

describe('Spinner Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('default rendering', () => {
    it('renders with default props - medium primary spinner with proper ARIA attributes', () => {
      render(<Spinner />);

      const spinner = screen.getByRole('status');
      expect(spinner).toBeInTheDocument();
      expect(spinner).toHaveAttribute('aria-label', 'Loading');
      expect(spinner.tagName.toLowerCase()).toBe('svg');
    });

    it('has accessible status role', () => {
      render(<Spinner />);

      const spinner = screen.getByRole('status');
      expect(spinner).toHaveAttribute('role', 'status');
    });

    it('has aria-label for screen readers', () => {
      render(<Spinner />);

      const spinner = screen.getByRole('status');
      expect(spinner).toHaveAttribute('aria-label', 'Loading');
    });
  });

  describe('size variants render correctly', () => {
    it('renders small size with correct dimensions', () => {
      render(<Spinner size="sm" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('w-4');
      expect(classes).toContain('h-4');
    });

    it('renders medium size with correct dimensions', () => {
      render(<Spinner size="md" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('w-6');
      expect(classes).toContain('h-6');
    });

    it('renders large size with correct dimensions', () => {
      render(<Spinner size="lg" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('w-8');
      expect(classes).toContain('h-8');
    });

    it('renders extra large size with correct dimensions', () => {
      render(<Spinner size="xl" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('w-12');
      expect(classes).toContain('h-12');
    });
  });

  describe('color variants apply correct styles', () => {
    it('renders primary variant with accent color', () => {
      render(<Spinner variant="primary" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('text-accent');
    });

    it('renders secondary variant with gray color', () => {
      render(<Spinner variant="secondary" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('text-gray-400');
    });

    it('renders white variant with white color', () => {
      render(<Spinner variant="white" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('text-white');
    });
  });

  describe('label functionality', () => {
    it('displays label when provided', () => {
      render(<Spinner label="Loading tasks..." />);

      expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
    });

    it('uses label as aria-label', () => {
      render(<Spinner label="Saving changes" />);

      const container = screen.getByTestId('spinner-with-label');
      expect(container).toHaveAttribute('aria-label', 'Saving changes');
    });

    it('renders spinner alongside label text', () => {
      render(<Spinner label="Processing" />);

      // Should have both the spinner SVG and the label text
      expect(screen.getByTestId('spinner')).toBeInTheDocument();
      expect(screen.getByText('Processing')).toBeInTheDocument();
    });
  });

  describe('delay functionality', () => {
    it('renders immediately when delay is 0 (default)', () => {
      render(<Spinner />);

      expect(screen.getByTestId('spinner')).toBeInTheDocument();
    });

    it('does not render immediately when delay is set', () => {
      render(<Spinner delay={300} />);

      expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();
    });

    it('renders after delay has passed', () => {
      render(<Spinner delay={300} />);

      expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(screen.getByTestId('spinner')).toBeInTheDocument();
    });

    it('cleans up timer on unmount', () => {
      const { unmount } = render(<Spinner delay={300} />);

      unmount();

      // No error should be thrown when timer fires after unmount
      act(() => {
        vi.advanceTimersByTime(300);
      });
    });
  });

  describe('animation', () => {
    it('has spin animation class', () => {
      render(<Spinner />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('animate-spin');
    });

    it('respects reduced motion preference via CSS class', () => {
      // Note: The actual reduced motion handling is done via globals.css
      // which applies animation-duration: 0.01ms to all elements when
      // prefers-reduced-motion is set. This test verifies the component
      // uses the standard animate-spin class that will be affected by that rule.
      render(<Spinner />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('animate-spin');
    });
  });

  describe('className prop', () => {
    it('accepts custom className', () => {
      render(<Spinner className="custom-class" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<Spinner className="my-spinner" size="lg" variant="secondary" />);

      const spinner = screen.getByTestId('spinner');
      const classes = spinner.getAttribute('class') ?? '';
      expect(classes).toContain('my-spinner');
      expect(classes).toContain('animate-spin');
      expect(classes).toContain('w-8');
      expect(classes).toContain('text-gray-400');
    });
  });

  describe('SVG structure', () => {
    it('renders as an SVG element', () => {
      render(<Spinner />);

      const spinner = screen.getByTestId('spinner');
      expect(spinner.tagName.toLowerCase()).toBe('svg');
    });

    it('has proper SVG attributes', () => {
      render(<Spinner />);

      const spinner = screen.getByTestId('spinner');
      expect(spinner).toHaveAttribute('viewBox', '0 0 24 24');
      expect(spinner).toHaveAttribute('fill', 'none');
    });
  });
});
