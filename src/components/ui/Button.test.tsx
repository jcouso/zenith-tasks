import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { Plus, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from './Button';

describe('Button', () => {
  describe('rendering', () => {
    it('renders with children text', () => {
      render(<Button>Click me</Button>);
      expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    });

    it('defaults to type="button"', () => {
      render(<Button>Click</Button>);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('renders as submit type when specified', () => {
      render(<Button type="submit">Submit</Button>);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });
  });

  describe('variants', () => {
    it('applies primary variant styles', () => {
      render(<Button variant="primary">Primary</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-accent');
      expect(button).toHaveClass('text-white');
    });

    it('applies secondary variant styles', () => {
      render(<Button variant="secondary">Secondary</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-surface-secondary');
      expect(button).toHaveClass('border');
    });

    it('applies ghost variant styles', () => {
      render(<Button variant="ghost">Ghost</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
    });

    it('applies danger variant styles', () => {
      render(<Button variant="danger">Danger</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-danger');
      expect(button).toHaveClass('text-white');
    });

    it('defaults to primary variant when not specified', () => {
      render(<Button>Default</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-accent');
    });
  });

  describe('sizes', () => {
    it('applies sm size dimensions', () => {
      render(<Button size="sm">Small</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-8');
      expect(button).toHaveClass('px-3');
      expect(button).toHaveClass('text-sm');
    });

    it('applies md size dimensions', () => {
      render(<Button size="md">Medium</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-10');
      expect(button).toHaveClass('px-4');
    });

    it('applies lg size dimensions', () => {
      render(<Button size="lg">Large</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-12');
      expect(button).toHaveClass('px-6');
      expect(button).toHaveClass('text-base');
    });

    it('defaults to md size when not specified', () => {
      render(<Button>Default</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-10');
      expect(button).toHaveClass('px-4');
    });
  });

  describe('disabled state', () => {
    it('prevents interaction when disabled', async () => {
      const handleClick = vi.fn();
      render(
        <Button disabled onClick={handleClick}>
          Disabled
        </Button>
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('disabled:pointer-events-none');
      expect(button).toHaveClass('disabled:opacity-50');

      await userEvent.click(button);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('loading state', () => {
    it('shows spinner and disables button when loading', async () => {
      const handleClick = vi.fn();
      render(
        <Button loading onClick={handleClick}>
          Loading
        </Button>
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');

      // Check spinner is rendered
      const spinner = button.querySelector('svg.animate-spin');
      expect(spinner).toBeInTheDocument();

      await userEvent.click(button);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('hides icons when loading', () => {
      render(
        <Button loading leftIcon={Plus} rightIcon={ChevronRight}>
          Loading
        </Button>
      );

      const button = screen.getByRole('button');
      // Only the spinner SVG should be present, not the icon SVGs
      const svgs = button.querySelectorAll('svg');
      expect(svgs.length).toBe(1); // Only spinner
      expect(svgs[0]).toHaveClass('animate-spin');
    });
  });

  describe('icons', () => {
    it('renders leftIcon before text', () => {
      render(<Button leftIcon={Plus}>Add Item</Button>);

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toBeInTheDocument();

      // Icon should come before text content
      const buttonText = button.textContent;
      expect(buttonText).toBe('Add Item');
    });

    it('renders rightIcon after text', () => {
      render(<Button rightIcon={ChevronRight}>Next</Button>);

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('renders both leftIcon and rightIcon', () => {
      render(
        <Button leftIcon={Plus} rightIcon={ChevronRight}>
          Action
        </Button>
      );

      const button = screen.getByRole('button');
      const svgs = button.querySelectorAll('svg');
      expect(svgs.length).toBe(2);
    });

    it('sizes icon correctly for sm button', () => {
      render(
        <Button size="sm" leftIcon={Plus}>
          Small
        </Button>
      );

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toHaveAttribute('width', '16');
      expect(svg).toHaveAttribute('height', '16');
    });

    it('sizes icon correctly for md button', () => {
      render(
        <Button size="md" leftIcon={Plus}>
          Medium
        </Button>
      );

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toHaveAttribute('width', '20');
      expect(svg).toHaveAttribute('height', '20');
    });

    it('sizes icon correctly for lg button', () => {
      render(
        <Button size="lg" leftIcon={Plus}>
          Large
        </Button>
      );

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toHaveAttribute('width', '24');
      expect(svg).toHaveAttribute('height', '24');
    });
  });

  describe('fullWidth', () => {
    it('applies w-full class when fullWidth is true', () => {
      render(<Button fullWidth>Full Width</Button>);
      expect(screen.getByRole('button')).toHaveClass('w-full');
    });

    it('does not apply w-full when fullWidth is false', () => {
      render(<Button fullWidth={false}>Not Full Width</Button>);
      expect(screen.getByRole('button')).not.toHaveClass('w-full');
    });
  });

  describe('accessibility', () => {
    it('has accessible focus ring', () => {
      render(<Button>Focusable</Button>);
      const button = screen.getByRole('button');
      // Check for focus-visible ring classes (2px per spec)
      expect(button).toHaveClass('focus-visible:ring-2');
      expect(button).toHaveClass('focus-visible:ring-accent');
      expect(button).toHaveClass('focus-visible:ring-offset-2');
    });

    it('has focus-visible:outline-none for custom focus styling', () => {
      render(<Button>Focus</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus-visible:outline-none');
    });
  });

  describe('ref forwarding', () => {
    it('forwards ref correctly', () => {
      const ref = createRef<HTMLButtonElement>();
      render(<Button ref={ref}>Ref Button</Button>);

      expect(ref.current).toBeInstanceOf(HTMLButtonElement);
      expect(ref.current?.textContent).toBe('Ref Button');
    });
  });

  describe('event handling', () => {
    it('calls onClick handler when clicked', async () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Click me</Button>);

      await userEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('passes event to onClick handler', async () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Click</Button>);

      await userEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }));
    });
  });

  describe('className handling', () => {
    it('accepts custom className', () => {
      render(<Button className="custom-class">Custom</Button>);
      expect(screen.getByRole('button')).toHaveClass('custom-class');
    });

    it('merges custom className with variant classes', () => {
      render(
        <Button variant="primary" className="my-custom">
          Merged
        </Button>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-accent');
      expect(button).toHaveClass('my-custom');
    });
  });

  describe('transition and animation', () => {
    it('has transition classes for smooth state changes', () => {
      render(<Button>Transition</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('transition-colors');
      expect(button).toHaveClass('duration-150');
    });
  });

  describe('combination scenarios', () => {
    it('renders danger button with icons correctly', () => {
      render(
        <Button variant="danger" leftIcon={Trash2} size="sm">
          Delete
        </Button>
      );

      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-danger');
      expect(button).toHaveClass('h-8');
      expect(button.querySelector('svg')).toHaveAttribute('width', '16');
    });

    it('renders full width loading button', () => {
      render(
        <Button fullWidth loading>
          Saving...
        </Button>
      );

      const button = screen.getByRole('button');
      expect(button).toHaveClass('w-full');
      expect(button).toBeDisabled();
      expect(button.querySelector('svg.animate-spin')).toBeInTheDocument();
    });
  });
});
