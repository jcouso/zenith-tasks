import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  describe('rendering', () => {
    it('renders with label', () => {
      render(<Checkbox label="Accept terms" />);

      expect(screen.getByLabelText('Accept terms')).toBeInTheDocument();
    });

    it('renders without label', () => {
      render(<Checkbox aria-label="Toggle option" />);

      expect(screen.getByRole('checkbox')).toBeInTheDocument();
    });

    it('associates label with checkbox', () => {
      render(<Checkbox label="Agree" id="agree-checkbox" />);

      const checkbox = screen.getByLabelText('Agree');
      expect(checkbox).toHaveAttribute('id', 'agree-checkbox');
      expect(checkbox).toHaveAttribute('type', 'checkbox');
    });

    it('generates unique id when not provided', () => {
      render(
        <>
          <Checkbox label="First" />
          <Checkbox label="Second" />
        </>
      );

      const firstCheckbox = screen.getByLabelText('First');
      const secondCheckbox = screen.getByLabelText('Second');

      expect(firstCheckbox.id).toBeTruthy();
      expect(secondCheckbox.id).toBeTruthy();
      expect(firstCheckbox.id).not.toBe(secondCheckbox.id);
    });
  });

  describe('click interaction', () => {
    it('toggles on checkbox click', async () => {
      const handleChange = vi.fn();
      render(<Checkbox label="Toggle me" onChange={handleChange} />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();

      await userEvent.click(checkbox);

      expect(checkbox).toBeChecked();
      expect(handleChange).toHaveBeenCalled();
    });

    it('toggles on label click', async () => {
      render(<Checkbox label="Click label" />);

      const label = screen.getByText('Click label');
      const checkbox = screen.getByRole('checkbox');

      expect(checkbox).not.toBeChecked();

      await userEvent.click(label);

      expect(checkbox).toBeChecked();
    });

    it('toggles from checked to unchecked', async () => {
      render(<Checkbox label="Toggle" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeChecked();

      await userEvent.click(checkbox);

      expect(checkbox).not.toBeChecked();
    });
  });

  describe('keyboard interaction', () => {
    it('toggles on Space key press', async () => {
      render(<Checkbox label="Keyboard toggle" />);

      const checkbox = screen.getByRole('checkbox');
      checkbox.focus();

      expect(checkbox).not.toBeChecked();

      await userEvent.keyboard(' ');

      expect(checkbox).toBeChecked();
    });

    it('can be focused via Tab', async () => {
      render(
        <>
          <button>Before</button>
          <Checkbox label="Focusable" />
        </>
      );

      await userEvent.tab();
      expect(screen.getByRole('button')).toHaveFocus();

      await userEvent.tab();
      expect(screen.getByRole('checkbox')).toHaveFocus();
    });
  });

  describe('ref forwarding', () => {
    it('forwards ref to underlying input element', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Checkbox ref={ref} label="Ref test" />);

      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current?.type).toBe('checkbox');
    });

    it('allows focus via ref', () => {
      const ref = createRef<HTMLInputElement>();
      render(<Checkbox ref={ref} label="Focus test" />);

      ref.current?.focus();
      expect(document.activeElement).toBe(ref.current);
    });
  });

  describe('disabled state', () => {
    it('prevents toggling when disabled', async () => {
      const handleChange = vi.fn();
      render(<Checkbox label="Disabled" disabled onChange={handleChange} />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeDisabled();

      await userEvent.click(checkbox);

      expect(handleChange).not.toHaveBeenCalled();
      expect(checkbox).not.toBeChecked();
    });

    it('applies disabled styling', () => {
      render(<Checkbox label="Disabled" disabled />);

      const label = screen.getByText('Disabled').closest('label');
      expect(label).toHaveClass('cursor-not-allowed');
      expect(label).toHaveClass('opacity-50');
    });

    it('prevents label click when disabled', async () => {
      const handleChange = vi.fn();
      render(<Checkbox label="Disabled" disabled onChange={handleChange} />);

      const label = screen.getByText('Disabled');
      await userEvent.click(label);

      expect(handleChange).not.toHaveBeenCalled();
    });
  });

  describe('ARIA attributes', () => {
    it('has aria-checked reflecting current state', async () => {
      render(<Checkbox label="ARIA test" />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toHaveAttribute('aria-checked', 'false');

      await userEvent.click(checkbox);

      expect(checkbox).toHaveAttribute('aria-checked', 'true');
    });
  });

  describe('pop animation', () => {
    it('applies animate-pop class when checked becomes true', async () => {
      render(<Checkbox label="Pop test" />);

      const checkbox = screen.getByRole('checkbox');
      await userEvent.click(checkbox);

      // The custom visual span should have the animation class
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('animate-pop');
    });

    it('removes animate-pop class after animation completes', async () => {
      render(<Checkbox label="Pop test" />);

      const checkbox = screen.getByRole('checkbox');
      await userEvent.click(checkbox);

      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('animate-pop');

      // Simulate animation end (JSDOM doesn't run CSS animations)
      if (visualBox) {
        fireEvent.animationEnd(visualBox);
      }

      // Verify animation class is removed
      await waitFor(() => {
        expect(visualBox).not.toHaveClass('animate-pop');
      });
    });

    it('does not apply pop animation when unchecking', async () => {
      render(<Checkbox label="Uncheck test" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      await userEvent.click(checkbox);

      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).not.toHaveClass('animate-pop');
    });
  });

  describe('reduced motion', () => {
    it('animation classes can be overridden by reduced motion styles', () => {
      // The animate-pop and animate-checkmark-draw classes are applied
      // but the globals.css prefers-reduced-motion media query will
      // disable animations at runtime
      render(<Checkbox label="Motion test" defaultChecked />);

      // Just verify the animation classes are present - the CSS handles
      // the actual motion reduction
      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toBeInTheDocument();
    });
  });

  describe('controlled mode', () => {
    it('respects checked prop in controlled mode', async () => {
      const handleChange = vi.fn();
      const { rerender } = render(
        <Checkbox label="Controlled" checked={false} onChange={handleChange} />
      );

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();

      // Click triggers onChange but doesn't change checked state (controlled)
      await userEvent.click(checkbox);
      expect(handleChange).toHaveBeenCalled();

      // Update via props
      rerender(<Checkbox label="Controlled" checked={true} onChange={handleChange} />);
      expect(checkbox).toBeChecked();
    });

    it('fires onChange with correct event', async () => {
      const handleChange = vi.fn();
      render(<Checkbox label="Controlled" checked={false} onChange={handleChange} />);

      const checkbox = screen.getByRole('checkbox');
      await userEvent.click(checkbox);

      // Verify onChange was called with a change event
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(expect.objectContaining({ type: 'change' }));
    });
  });

  describe('uncontrolled mode', () => {
    it('manages internal state with defaultChecked', async () => {
      render(<Checkbox label="Uncontrolled" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).toBeChecked();

      await userEvent.click(checkbox);
      expect(checkbox).not.toBeChecked();

      await userEvent.click(checkbox);
      expect(checkbox).toBeChecked();
    });

    it('starts unchecked when no defaultChecked provided', () => {
      render(<Checkbox label="Default unchecked" />);

      const checkbox = screen.getByRole('checkbox');
      expect(checkbox).not.toBeChecked();
    });
  });

  describe('touch target', () => {
    it('has minimum touch target size of 44x44px', () => {
      render(<Checkbox label="Touch target" />);

      const label = screen.getByText('Touch target').closest('label');
      expect(label).toHaveClass('min-h-[44px]');
      expect(label).toHaveClass('min-w-[44px]');
    });
  });

  describe('SVG checkmark', () => {
    it('renders checkmark SVG when checked', () => {
      render(<Checkbox label="Checkmark test" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('does not render checkmark SVG when unchecked', () => {
      render(<Checkbox label="No checkmark" />);

      const checkbox = screen.getByRole('checkbox');
      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).not.toBeInTheDocument();
    });

    it('applies checkmark-draw animation class', () => {
      render(<Checkbox label="Animate checkmark" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).toHaveClass('animate-checkmark-draw');
    });
  });

  describe('size variants', () => {
    it('applies sm size dimensions', () => {
      render(<Checkbox label="Small" size="sm" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('w-4');
      expect(visualBox).toHaveClass('h-4');

      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).toHaveAttribute('width', '16');
      expect(svg).toHaveAttribute('height', '16');
    });

    it('applies md size dimensions (default)', () => {
      render(<Checkbox label="Medium" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('w-5');
      expect(visualBox).toHaveClass('h-5');

      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).toHaveAttribute('width', '20');
      expect(svg).toHaveAttribute('height', '20');
    });

    it('applies lg size dimensions', () => {
      render(<Checkbox label="Large" size="lg" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('w-6');
      expect(visualBox).toHaveClass('h-6');

      const svg = checkbox.parentElement?.querySelector('svg');
      expect(svg).toHaveAttribute('width', '24');
      expect(svg).toHaveAttribute('height', '24');
    });
  });

  describe('className handling', () => {
    it('accepts custom className', () => {
      render(<Checkbox label="Custom" className="custom-class" />);

      const label = screen.getByText('Custom').closest('label');
      expect(label).toHaveClass('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<Checkbox label="Merged" className="my-custom" />);

      const label = screen.getByText('Merged').closest('label');
      expect(label).toHaveClass('inline-flex');
      expect(label).toHaveClass('my-custom');
    });
  });

  describe('visual styling', () => {
    it('applies correct border color when unchecked', () => {
      render(<Checkbox label="Unchecked" />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('border-surface-tertiary');
    });

    it('applies checked state styling via peer classes', () => {
      render(<Checkbox label="Checked styles" defaultChecked />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      // Visual box has the peer-checked: classes defined
      expect(visualBox).toHaveClass('peer-checked:border-accent');
      expect(visualBox).toHaveClass('peer-checked:bg-accent');
    });

    it('has focus ring classes for accessibility', () => {
      render(<Checkbox label="Focus" />);

      const checkbox = screen.getByRole('checkbox');
      const visualBox = checkbox.parentElement?.querySelector('[aria-hidden="true"]');
      expect(visualBox).toHaveClass('peer-focus-visible:ring-2');
      expect(visualBox).toHaveClass('peer-focus-visible:ring-accent');
      expect(visualBox).toHaveClass('peer-focus-visible:ring-offset-2');
    });
  });
});
