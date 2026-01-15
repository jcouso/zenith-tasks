import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tag } from 'lucide-react';
import { Badge } from './Badge';
import { Icon } from './Icon';

describe('Badge', () => {
  describe('Rendering', () => {
    it('renders with children text', () => {
      render(<Badge>Label</Badge>);
      expect(screen.getByText('Label')).toBeInTheDocument();
    });

    it('renders with default variant styling', () => {
      render(<Badge>Default</Badge>);
      const badge = screen.getByText('Default');
      expect(badge).toHaveClass('bg-gray-100');
      expect(badge).toHaveClass('text-gray-700');
    });

    it('renders with custom className merged correctly', () => {
      render(<Badge className="custom-class">Custom</Badge>);
      const badge = screen.getByText('Custom');
      expect(badge).toHaveClass('custom-class');
      // Should also have default variant classes
      expect(badge).toHaveClass('bg-gray-100');
    });

    it('renders as a span element', () => {
      render(<Badge>Span</Badge>);
      const badge = screen.getByText('Span');
      expect(badge.tagName).toBe('SPAN');
    });
  });

  describe('Priority Variants', () => {
    it('applies P1 variant with red styling', () => {
      render(<Badge variant="p1">P1</Badge>);
      const badge = screen.getByText('P1');
      expect(badge).toHaveClass('bg-red-100');
      expect(badge).toHaveClass('text-red-700');
    });

    it('applies P2 variant with orange styling', () => {
      render(<Badge variant="p2">P2</Badge>);
      const badge = screen.getByText('P2');
      expect(badge).toHaveClass('bg-orange-100');
      expect(badge).toHaveClass('text-orange-700');
    });

    it('applies P3 variant with blue styling', () => {
      render(<Badge variant="p3">P3</Badge>);
      const badge = screen.getByText('P3');
      expect(badge).toHaveClass('bg-blue-100');
      expect(badge).toHaveClass('text-blue-700');
    });

    it('applies P4 variant with slate/gray styling', () => {
      render(<Badge variant="p4">P4</Badge>);
      const badge = screen.getByText('P4');
      expect(badge).toHaveClass('bg-slate-100');
      expect(badge).toHaveClass('text-slate-600');
    });
  });

  describe('Semantic Variants', () => {
    it('applies success variant with green styling', () => {
      render(<Badge variant="success">Success</Badge>);
      const badge = screen.getByText('Success');
      expect(badge).toHaveClass('bg-green-100');
      expect(badge).toHaveClass('text-green-700');
    });

    it('applies warning variant with amber styling', () => {
      render(<Badge variant="warning">Warning</Badge>);
      const badge = screen.getByText('Warning');
      expect(badge).toHaveClass('bg-amber-100');
      expect(badge).toHaveClass('text-amber-700');
    });

    it('applies danger variant with distinct red styling from P1', () => {
      render(<Badge variant="danger">Danger</Badge>);
      const badge = screen.getByText('Danger');
      // Danger uses darker text than P1 to visually distinguish it
      expect(badge).toHaveClass('bg-red-100');
      expect(badge).toHaveClass('text-red-800');
    });

    it('distinguishes danger variant from P1 variant', () => {
      render(
        <>
          <Badge variant="p1">P1 Badge</Badge>
          <Badge variant="danger">Danger Badge</Badge>
        </>
      );
      const p1Badge = screen.getByText('P1 Badge');
      const dangerBadge = screen.getByText('Danger Badge');
      // P1 uses text-red-700, danger uses text-red-800
      expect(p1Badge).toHaveClass('text-red-700');
      expect(dangerBadge).toHaveClass('text-red-800');
    });
  });

  describe('Sizes', () => {
    it('applies sm size with compact styles (default)', () => {
      render(<Badge size="sm">Small</Badge>);
      const badge = screen.getByText('Small');
      expect(badge).toHaveClass('text-xs');
      expect(badge).toHaveClass('px-2');
      expect(badge).toHaveClass('py-0.5');
    });

    it('applies md size with standard styles', () => {
      render(<Badge size="md">Medium</Badge>);
      const badge = screen.getByText('Medium');
      expect(badge).toHaveClass('text-sm');
      expect(badge).toHaveClass('px-2.5');
      expect(badge).toHaveClass('py-1');
    });

    it('defaults to sm size when not specified', () => {
      render(<Badge>Default Size</Badge>);
      const badge = screen.getByText('Default Size');
      expect(badge).toHaveClass('text-xs');
      expect(badge).toHaveClass('px-2');
    });
  });

  describe('Icon Integration', () => {
    it('renders with leading icon', () => {
      render(<Badge icon={<Icon icon={Tag} size="sm" data-testid="icon" />}>With Icon</Badge>);
      expect(screen.getByText('With Icon')).toBeInTheDocument();
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('renders icon before text content', () => {
      render(<Badge icon={<Icon icon={Tag} size="sm" />}>Label</Badge>);
      const badge = screen.getByText('Label').parentElement ?? screen.getByText('Label');
      const svg = badge.querySelector('svg');
      expect(svg).toBeInTheDocument();
      // Icon should come before text in DOM order
      const children = Array.from(badge.childNodes);
      const svgIndex = children.findIndex((child) => child.nodeName === 'svg');
      const textIndex = children.findIndex((child) => child.textContent === 'Label');
      expect(svgIndex).toBeLessThan(textIndex);
    });

    it('applies gap class for proper icon spacing', () => {
      render(<Badge size="sm">Gap</Badge>);
      const badge = screen.getByText('Gap');
      expect(badge).toHaveClass('gap-1');
    });

    it('applies larger gap for md size', () => {
      render(<Badge size="md">Gap MD</Badge>);
      const badge = screen.getByText('Gap MD');
      expect(badge).toHaveClass('gap-1.5');
    });
  });

  describe('Dismissible', () => {
    it('shows dismiss button when dismissible=true', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Dismissible
        </Badge>
      );
      expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
    });

    it('hides dismiss button when dismissible is false', () => {
      render(<Badge dismissible={false}>Not Dismissible</Badge>);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('hides dismiss button when dismissible is not specified', () => {
      render(<Badge>No Dismiss</Badge>);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('calls onDismiss callback when dismiss button is clicked', async () => {
      const handleDismiss = vi.fn();
      render(
        <Badge dismissible onDismiss={handleDismiss}>
          Click to dismiss
        </Badge>
      );

      await userEvent.click(screen.getByRole('button'));
      expect(handleDismiss).toHaveBeenCalledTimes(1);
    });

    it('dismiss button is keyboard accessible with Enter key', async () => {
      const handleDismiss = vi.fn();
      render(
        <Badge dismissible onDismiss={handleDismiss}>
          Keyboard
        </Badge>
      );

      const button = screen.getByRole('button');
      button.focus();
      await userEvent.keyboard('{Enter}');
      expect(handleDismiss).toHaveBeenCalledTimes(1);
    });

    it('dismiss button is keyboard accessible with Space key', async () => {
      const handleDismiss = vi.fn();
      render(
        <Badge dismissible onDismiss={handleDismiss}>
          Keyboard Space
        </Badge>
      );

      const button = screen.getByRole('button');
      button.focus();
      await userEvent.keyboard(' ');
      expect(handleDismiss).toHaveBeenCalledTimes(1);
    });

    it('dismiss button has accessible ARIA label with badge content', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          work
        </Badge>
      );
      expect(screen.getByRole('button', { name: 'Remove work' })).toBeInTheDocument();
    });

    it('dismiss button has generic ARIA label for non-string children', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          <span>Complex child</span>
        </Badge>
      );
      expect(screen.getByRole('button', { name: 'Remove item' })).toBeInTheDocument();
    });

    it('dismiss button has expanded touch target', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Touch
        </Badge>
      );
      const button = screen.getByRole('button');
      // The expanded hit area is created by an absolutely positioned span
      const hitArea = button.querySelector('span.absolute');
      expect(hitArea).toBeInTheDocument();
      expect(hitArea).toHaveClass('-inset-1.5');
    });
  });

  describe('Accessibility', () => {
    it('has visible focus ring on dismiss button', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Focus
        </Badge>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus-visible:ring-2');
    });

    it('dismiss button icon is hidden from screen readers', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Icon A11y
        </Badge>
      );
      const button = screen.getByRole('button');
      const icon = button.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });

    it('dismiss button has type="button" to prevent form submission', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Form Safe
        </Badge>
      );
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });
  });

  describe('Dark Mode', () => {
    it('has dark mode classes for default variant', () => {
      render(<Badge>Dark Default</Badge>);
      const badge = screen.getByText('Dark Default');
      expect(badge).toHaveClass('dark:bg-gray-800');
      expect(badge).toHaveClass('dark:text-gray-300');
    });

    it('has dark mode classes for P1 variant', () => {
      render(<Badge variant="p1">Dark P1</Badge>);
      const badge = screen.getByText('Dark P1');
      expect(badge).toHaveClass('dark:bg-red-900/30');
      expect(badge).toHaveClass('dark:text-red-400');
    });

    it('has dark mode classes for P2 variant', () => {
      render(<Badge variant="p2">Dark P2</Badge>);
      const badge = screen.getByText('Dark P2');
      expect(badge).toHaveClass('dark:bg-orange-900/30');
      expect(badge).toHaveClass('dark:text-orange-400');
    });

    it('has dark mode classes for P3 variant', () => {
      render(<Badge variant="p3">Dark P3</Badge>);
      const badge = screen.getByText('Dark P3');
      expect(badge).toHaveClass('dark:bg-blue-900/30');
      expect(badge).toHaveClass('dark:text-blue-400');
    });

    it('has dark mode classes for P4 variant', () => {
      render(<Badge variant="p4">Dark P4</Badge>);
      const badge = screen.getByText('Dark P4');
      expect(badge).toHaveClass('dark:bg-slate-800');
      expect(badge).toHaveClass('dark:text-slate-400');
    });

    it('has dark mode classes for success variant', () => {
      render(<Badge variant="success">Dark Success</Badge>);
      const badge = screen.getByText('Dark Success');
      expect(badge).toHaveClass('dark:bg-green-900/30');
      expect(badge).toHaveClass('dark:text-green-400');
    });

    it('has dark mode classes for warning variant', () => {
      render(<Badge variant="warning">Dark Warning</Badge>);
      const badge = screen.getByText('Dark Warning');
      expect(badge).toHaveClass('dark:bg-amber-900/30');
      expect(badge).toHaveClass('dark:text-amber-400');
    });

    it('has dark mode classes for danger variant', () => {
      render(<Badge variant="danger">Dark Danger</Badge>);
      const badge = screen.getByText('Dark Danger');
      expect(badge).toHaveClass('dark:bg-red-900/40');
      expect(badge).toHaveClass('dark:text-red-300');
    });

    it('dismiss button has dark mode hover styling', () => {
      render(
        <Badge dismissible onDismiss={vi.fn()}>
          Dark Dismiss
        </Badge>
      );
      const button = screen.getByRole('button');
      expect(button).toHaveClass('dark:hover:bg-white/10');
    });
  });

  describe('Base Styling', () => {
    it('has inline-flex display', () => {
      render(<Badge>Flex</Badge>);
      expect(screen.getByText('Flex')).toHaveClass('inline-flex');
    });

    it('has items-center for vertical alignment', () => {
      render(<Badge>Aligned</Badge>);
      expect(screen.getByText('Aligned')).toHaveClass('items-center');
    });

    it('has rounded-full for pill shape', () => {
      render(<Badge>Rounded</Badge>);
      expect(screen.getByText('Rounded')).toHaveClass('rounded-full');
    });

    it('has font-medium for text weight', () => {
      render(<Badge>Weight</Badge>);
      expect(screen.getByText('Weight')).toHaveClass('font-medium');
    });
  });

  describe('Combination Scenarios', () => {
    it('renders P1 priority badge with icon correctly', () => {
      render(
        <Badge variant="p1" icon={<Icon icon={Tag} size="sm" />}>
          Urgent
        </Badge>
      );
      const badge = screen.getByText('Urgent');
      expect(badge).toHaveClass('bg-red-100');
      expect(badge.querySelector('svg')).toBeInTheDocument();
    });

    it('renders dismissible tag with md size', async () => {
      const handleDismiss = vi.fn();
      render(
        <Badge size="md" dismissible onDismiss={handleDismiss}>
          Large Tag
        </Badge>
      );

      const badge = screen.getByText('Large Tag');
      expect(badge).toHaveClass('text-sm');
      expect(badge).toHaveClass('px-2.5');

      await userEvent.click(screen.getByRole('button'));
      expect(handleDismiss).toHaveBeenCalled();
    });

    it('renders custom styled success badge', () => {
      render(
        <Badge variant="success" className="uppercase tracking-wide">
          Done
        </Badge>
      );
      const badge = screen.getByText('Done');
      expect(badge).toHaveClass('bg-green-100');
      expect(badge).toHaveClass('uppercase');
      expect(badge).toHaveClass('tracking-wide');
    });
  });
});
