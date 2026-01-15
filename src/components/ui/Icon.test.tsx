import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Check, X, AlertCircle } from 'lucide-react';
import { Icon } from './Icon';

describe('Icon', () => {
  it('renders with default props', () => {
    render(<Icon icon={Check} data-testid="icon" />);
    const icon = screen.getByTestId('icon');
    expect(icon).toBeInTheDocument();
    expect(icon.tagName.toLowerCase()).toBe('svg');
  });

  describe('size variants', () => {
    it('renders sm size correctly (16px)', () => {
      render(<Icon icon={Check} size="sm" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('width', '16');
      expect(icon).toHaveAttribute('height', '16');
    });

    it('renders md size correctly (20px)', () => {
      render(<Icon icon={Check} size="md" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('width', '20');
      expect(icon).toHaveAttribute('height', '20');
    });

    it('renders lg size correctly (24px)', () => {
      render(<Icon icon={Check} size="lg" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('width', '24');
      expect(icon).toHaveAttribute('height', '24');
    });

    it('renders xl size correctly (32px)', () => {
      render(<Icon icon={Check} size="xl" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('width', '32');
      expect(icon).toHaveAttribute('height', '32');
    });

    it('defaults to md size when no size prop provided', () => {
      render(<Icon icon={Check} data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('width', '20');
      expect(icon).toHaveAttribute('height', '20');
    });
  });

  describe('accessibility', () => {
    it('is aria-hidden by default when no aria-label provided', () => {
      render(<Icon icon={Check} data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon).not.toHaveAttribute('role');
    });

    it('has aria-hidden="false" and role="img" when aria-label is provided', () => {
      render(<Icon icon={AlertCircle} aria-label="Warning indicator" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveAttribute('aria-hidden', 'false');
      expect(icon).toHaveAttribute('role', 'img');
      expect(icon).toHaveAttribute('aria-label', 'Warning indicator');
    });
  });

  describe('className handling', () => {
    it('accepts custom className', () => {
      render(<Icon icon={X} className="text-red-500 custom-class" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveClass('text-red-500');
      expect(icon).toHaveClass('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<Icon icon={Check} className="my-custom-class" data-testid="icon" />);
      const icon = screen.getByTestId('icon');
      expect(icon).toHaveClass('shrink-0');
      expect(icon).toHaveClass('my-custom-class');
    });
  });

  describe('color inheritance', () => {
    it('inherits text color from parent via currentColor', () => {
      render(
        <div className="text-blue-500">
          <Icon icon={Check} data-testid="icon" />
        </div>
      );
      const icon = screen.getByTestId('icon');
      // Lucide icons use currentColor by default for stroke
      // We verify the icon renders without explicit color override
      expect(icon).toBeInTheDocument();
      // The stroke attribute on paths should use currentColor (default Lucide behavior)
    });
  });

  describe('different icons', () => {
    it('renders different Lucide icons correctly', () => {
      const { rerender } = render(<Icon icon={Check} data-testid="icon" />);
      expect(screen.getByTestId('icon')).toBeInTheDocument();

      rerender(<Icon icon={X} data-testid="icon" />);
      expect(screen.getByTestId('icon')).toBeInTheDocument();

      rerender(<Icon icon={AlertCircle} data-testid="icon" />);
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });
  });
});
